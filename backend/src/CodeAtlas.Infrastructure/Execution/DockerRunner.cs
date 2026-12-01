using System.ComponentModel;
using System.Diagnostics;
using System.Formats.Tar;
using System.Globalization;
using System.Text;
using CodeAtlas.Application.Features.Execution;
using CodeAtlas.Domain.Execution;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace CodeAtlas.Infrastructure.Execution;

public sealed class DockerOptions
{
    public const string Section = "Execution:Docker";

    /// <summary>The docker CLI; a full path when it is not on PATH.</summary>
    public string Executable { get; set; } = "docker";

    /// <summary>How often a running job checks for Cancel.</summary>
    public int CancelPollMs { get; set; } = 1000;
}

/// <summary>
/// Runs one job in a throw-away container through the docker CLI (D-48; no client library). Isolation: no network,
/// read-only root with tmpfs <c>/work</c> and <c>/tmp</c>, an unprivileged user, every capability dropped, no
/// privilege escalation, and memory, swap, CPU, process and open-file limits. Files go in as a tar on stdin, never
/// as a bind mount. A wall-clock timeout or a Cancel kills the container; output is capped per stream.
/// </summary>
public sealed partial class DockerRunner(IOptions<DockerOptions> options, ILogger<DockerRunner> logger) : ISandboxRunner
{
    public const int MaxOutputBytes = 1024 * 1024;
    public const string User = "10001:10001";

    /// <summary>The <c>docker</c> arguments for <paramref name="request"/>; nothing from user content except the validated entry path.</summary>
    public static IReadOnlyList<string> Arguments(RunRequest request)
    {
        var limits = request.Limits;
        var args = new List<string>
        {
            "run", "--rm", "-i",
            "--name", request.JobName,
            "--network", "none",
            "--read-only",
            "--tmpfs", "/work:rw,exec,nosuid,nodev,mode=1777,size=256m",
            "--tmpfs", "/tmp:rw,exec,nosuid,nodev,mode=1777,size=64m",
            "--user", User,
            "--cap-drop", "ALL",
            "--security-opt", "no-new-privileges",
            "--pids-limit", limits.Pids.ToString(CultureInfo.InvariantCulture),
            "--memory", limits.MemoryMb.ToString(CultureInfo.InvariantCulture) + "m",
            "--memory-swap", limits.MemoryMb.ToString(CultureInfo.InvariantCulture) + "m",
            "--cpus", limits.Cpus.ToString(CultureInfo.InvariantCulture),
            "--ulimit", "nofile=256:256",
            "--workdir", "/work",
        };
        foreach (var (key, value) in request.Runtime.Environment.OrderBy(e => e.Key, StringComparer.Ordinal))
        {
            args.Add("-e");
            args.Add(key + "=" + value);
        }

        args.AddRange([request.Runtime.Image, "sh", "-c", request.Runtime.Script, "sh"]);
        if (request.EntryPath is not null)
        {
            args.Add(request.EntryPath);
        }

        return args;
    }

    /// <summary>The tar stream extracted into <c>/work</c>: support files, then the user's files under the runtime's source folder.</summary>
    public static byte[] Tar(RunRequest request)
    {
        using var stream = new MemoryStream();
        using (var writer = new TarWriter(stream, TarEntryFormat.Pax, leaveOpen: true))
        {
            foreach (var file in request.Runtime.SupportFiles)
            {
                Add(writer, file.Path, file.Content);
            }

            foreach (var file in request.Files)
            {
                Add(writer, request.Runtime.SourceFolder + "/" + file.Path, file.Content);
            }
        }

        return stream.ToArray();
    }

    public async Task<RunOutcome> RunAsync(RunRequest request, Func<CancellationToken, Task<bool>> cancelRequested, CancellationToken cancellationToken)
    {
        var watch = Stopwatch.StartNew();
        var start = new ProcessStartInfo(options.Value.Executable)
        {
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
        };
        foreach (var argument in Arguments(request))
        {
            start.ArgumentList.Add(argument);
        }

        using var process = new Process { StartInfo = start };
        try
        {
            process.Start();
        }
        catch (Win32Exception problem)
        {
            LogCliMissing(problem);
            return new RunOutcome(ExecutionStatus.Failed, null, 0, string.Empty, false, "The worker cannot start containers.", false);
        }

        var stdout = CappedReader.ReadAsync(process.StandardOutput.BaseStream, MaxOutputBytes);
        var stderr = CappedReader.ReadAsync(process.StandardError.BaseStream, MaxOutputBytes);
        await WriteInputAsync(process, Tar(request), cancellationToken);

        var status = await WaitAsync(process, request, cancelRequested, cancellationToken);
        if (status is not null)
        {
            await KillAsync(request.JobName);
            await process.WaitForExitAsync(CancellationToken.None);
        }

        var (outText, outCut) = await stdout;
        var (errText, errCut) = await stderr;
        var exitCode = process.ExitCode;
        var finished = status ?? (exitCode == 0 ? ExecutionStatus.Succeeded : ExecutionStatus.Failed);
        return new RunOutcome(finished, exitCode, (int)watch.ElapsedMilliseconds, outText, outCut, errText, errCut);
    }

    /// <summary>Null when the process ended by itself; otherwise the status it is stopped with (timed-out, cancelled).</summary>
    private async Task<string?> WaitAsync(
        Process process, RunRequest request, Func<CancellationToken, Task<bool>> cancelRequested, CancellationToken cancellationToken)
    {
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        deadline.CancelAfter(request.Limits.TimeoutMs);
        while (true)
        {
            using var poll = CancellationTokenSource.CreateLinkedTokenSource(deadline.Token);
            poll.CancelAfter(options.Value.CancelPollMs);
            try
            {
                await process.WaitForExitAsync(poll.Token);
                return null;
            }
            catch (OperationCanceledException) when (deadline.IsCancellationRequested)
            {
                return cancellationToken.IsCancellationRequested ? ExecutionStatus.Cancelled : ExecutionStatus.TimedOut;
            }
            catch (OperationCanceledException)
            {
                if (await cancelRequested(cancellationToken))
                {
                    return ExecutionStatus.Cancelled;
                }
            }
        }
    }

    private async Task WriteInputAsync(Process process, byte[] tar, CancellationToken cancellationToken)
    {
        try
        {
            await process.StandardInput.BaseStream.WriteAsync(tar, cancellationToken);
            await process.StandardInput.BaseStream.FlushAsync(cancellationToken);
        }
        catch (IOException problem)
        {
            // The container ended before reading everything (e.g. it failed to start); its output says why.
            LogInputClosed(problem);
        }
        finally
        {
            process.StandardInput.Close();
        }
    }

    /// <summary>Stops the container; <c>--rm</c> then removes it. Failures are logged, never thrown.</summary>
    private async Task KillAsync(string name)
    {
        try
        {
            var kill = new ProcessStartInfo(options.Value.Executable) { UseShellExecute = false, RedirectStandardOutput = true, RedirectStandardError = true };
            foreach (var argument in new[] { "rm", "-f", name })
            {
                kill.ArgumentList.Add(argument);
            }

            using var process = Process.Start(kill);
            if (process is not null)
            {
                await process.WaitForExitAsync(CancellationToken.None);
            }
        }
        catch (Win32Exception problem)
        {
            LogRemoveFailed(problem, name);
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "The docker CLI could not be started.")]
    private partial void LogCliMissing(Exception problem);

    [LoggerMessage(Level = LogLevel.Warning, Message = "The container closed its input early.")]
    private partial void LogInputClosed(Exception problem);

    [LoggerMessage(Level = LogLevel.Error, Message = "Could not remove container {Name}.")]
    private partial void LogRemoveFailed(Exception problem, string name);

    private static void Add(TarWriter writer, string path, string content)
    {
        var entry = new PaxTarEntry(TarEntryType.RegularFile, path)
        {
            Mode = UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.GroupRead | UnixFileMode.OtherRead,
            DataStream = new MemoryStream(Encoding.UTF8.GetBytes(content)),
        };
        writer.WriteEntry(entry);
    }
}

/// <summary>Reads a stream to its end but keeps at most a fixed number of bytes, so a flood of output cannot fill memory or block the pipe.</summary>
public static class CappedReader
{
    public static async Task<(string Text, bool Truncated)> ReadAsync(Stream stream, int maxBytes)
    {
        var kept = new MemoryStream();
        var buffer = new byte[16 * 1024];
        var truncated = false;
        int read;
        while ((read = await stream.ReadAsync(buffer)) > 0)
        {
            var room = maxBytes - (int)kept.Length;
            if (room > 0)
            {
                kept.Write(buffer, 0, Math.Min(room, read));
            }

            truncated |= read > room;
        }

        return (Encoding.UTF8.GetString(kept.GetBuffer(), 0, (int)kept.Length), truncated);
    }
}
