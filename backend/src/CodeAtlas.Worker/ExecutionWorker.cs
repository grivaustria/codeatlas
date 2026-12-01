using System.Diagnostics;
using CodeAtlas.Application.Features.Execution;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace CodeAtlas.Worker;

public sealed class WorkerOptions
{
    public const string Section = "Execution:Worker";

    /// <summary>How long an idle worker waits before looking at the queue again.</summary>
    public int PollIntervalMs { get; set; } = 1000;

    /// <summary>Pull the runtime images at start, so a run's timeout never includes a download.</summary>
    public bool PullImagesOnStart { get; set; } = true;

    /// <summary>Extra time past a job's timeout before a still-running job counts as lost.</summary>
    public int StaleGraceSeconds { get; set; } = 120;
}

/// <summary>
/// The worker loop (D-47): fail jobs a lost worker left running, then claim one queued job at a time, run it in the
/// sandbox and store the outcome. One job per worker; run more workers for more throughput.
/// </summary>
public sealed partial class ExecutionWorker(
    IServiceScopeFactory scopes,
    ISandboxRunner sandbox,
    IOptions<WorkerOptions> options,
    IOptions<Infrastructure.Execution.DockerOptions> docker,
    ILogger<ExecutionWorker> logger) : BackgroundService
{
    private readonly string name = Environment.MachineName + "-" + Environment.ProcessId;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (options.Value.PullImagesOnStart)
        {
            await PullImagesAsync(stoppingToken);
        }

        await RecoverAsync(stoppingToken);
        while (!stoppingToken.IsCancellationRequested)
        {
            var ran = await RunNextAsync(stoppingToken);
            if (!ran)
            {
                await Task.Delay(options.Value.PollIntervalMs, stoppingToken);
            }
        }
    }

    private async Task<bool> RunNextAsync(CancellationToken stoppingToken)
    {
        using var scope = scopes.CreateScope();
        var dispatcher = scope.ServiceProvider.GetRequiredService<JobDispatcher>();
        var job = await dispatcher.ClaimNextAsync(name, stoppingToken);
        if (job is null)
        {
            return false;
        }

        LogRunning(job.Uid, job.Request.Runtime.Name);
        var outcome = await sandbox.RunAsync(job.Request, ct => IsCancelRequestedAsync(job.JobId, ct), stoppingToken);
        await dispatcher.CompleteAsync(job.JobId, outcome, CancellationToken.None);
        LogFinished(job.Uid, outcome.Status, outcome.DurationMs);
        return true;
    }

    /// <summary>Each check uses its own scope: the run can last minutes and the dispatcher's context must stay fresh.</summary>
    private async Task<bool> IsCancelRequestedAsync(long jobId, CancellationToken cancellationToken)
    {
        using var scope = scopes.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<JobDispatcher>().IsCancelRequestedAsync(jobId, cancellationToken);
    }

    private async Task RecoverAsync(CancellationToken stoppingToken)
    {
        using var scope = scopes.CreateScope();
        var failed = await scope.ServiceProvider.GetRequiredService<JobDispatcher>()
            .RecoverStaleAsync(TimeSpan.FromSeconds(options.Value.StaleGraceSeconds), stoppingToken);
        if (failed > 0)
        {
            LogRecovered(failed);
        }
    }

    private async Task PullImagesAsync(CancellationToken stoppingToken)
    {
        foreach (var image in RuntimeCatalog.All.Select(r => r.Image).Distinct())
        {
            try
            {
                var start = new ProcessStartInfo(docker.Value.Executable) { UseShellExecute = false };
                start.ArgumentList.Add("pull");
                start.ArgumentList.Add(image);
                using var process = Process.Start(start);
                if (process is not null)
                {
                    await process.WaitForExitAsync(stoppingToken);
                }
            }
            catch (System.ComponentModel.Win32Exception problem)
            {
                LogPullFailed(problem, image);
            }
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Could not pull {Image}: is the docker CLI installed?")]
    private partial void LogPullFailed(Exception problem, string image);

    [LoggerMessage(Level = LogLevel.Information, Message = "Running job {Uid} ({Runtime}).")]
    private partial void LogRunning(Guid uid, string runtime);

    [LoggerMessage(Level = LogLevel.Information, Message = "Job {Uid} finished: {Status} in {DurationMs} ms.")]
    private partial void LogFinished(Guid uid, string status, int durationMs);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Failed {Count} jobs left running by a lost worker.")]
    private partial void LogRecovered(int count);
}
