namespace CodeAtlas.Application.Features.Execution;

/// <summary>One run as the worker hands it to the sandbox.</summary>
public sealed record RunRequest(string JobName, RuntimeDefinition Runtime, IReadOnlyList<RunFile> Files, string? EntryPath, RuntimeLimits Limits);

/// <summary>
/// What a run produced. <see cref="Status"/> is a finished <c>ExecutionStatus</c>; <see cref="ExitCode"/> is null
/// when the process never started.
/// </summary>
public sealed record RunOutcome(
    string Status,
    int? ExitCode,
    int DurationMs,
    string Stdout,
    bool StdoutTruncated,
    string Stderr,
    bool StderrTruncated);

/// <summary>
/// Runs untrusted code in isolation (D-48). Only the worker host registers an implementation: the API never runs
/// code (D-06). <paramref name="cancelRequested"/> is polled while the run is in progress.
/// </summary>
public interface ISandboxRunner
{
    Task<RunOutcome> RunAsync(RunRequest request, Func<CancellationToken, Task<bool>> cancelRequested, CancellationToken cancellationToken);
}
