using System.Text.Json;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Domain.Execution;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Execution;

/// <summary>A job the worker owns: its row id for updates and the request for the sandbox.</summary>
public sealed record ClaimedJob(long JobId, Guid Uid, RunRequest Request);

/// <summary>
/// The worker side of the queue (D-47). A job is claimed with a conditional update on <c>Status = queued</c>: of
/// two workers racing for one row exactly one changes it, on PostgreSQL and SQLite alike (no provider-specific
/// <c>SKIP LOCKED</c>). Status changes use direct updates; the result row is an audited insert.
/// </summary>
public sealed class JobDispatcher(IAppDbContext db, TimeProvider clock)
{
    private const int ClaimAttempts = 5;

    public const string LostWorkerMessage = "The worker stopped before the run finished; start it again.";

    /// <summary>The oldest queued job, now running under <paramref name="workerName"/>; null when the queue is empty.</summary>
    public async Task<ClaimedJob?> ClaimNextAsync(string workerName, CancellationToken cancellationToken)
    {
        for (var attempt = 0; attempt < ClaimAttempts; attempt++)
        {
            var id = await db.ExecutionJobs.AsNoTracking()
                .Where(j => j.Status == ExecutionStatus.Queued)
                .OrderBy(j => j.QueuedAt).ThenBy(j => j.ExecutionJobId)
                .Select(j => j.ExecutionJobId)
                .FirstOrDefaultAsync(cancellationToken);
            if (id == 0)
            {
                return null;
            }

            var now = clock.GetUtcNow().UtcDateTime;
            var claimed = await db.ExecutionJobs
                .Where(j => j.ExecutionJobId == id && j.Status == ExecutionStatus.Queued)
                .ExecuteUpdateAsync(set => set
                    .SetProperty(j => j.Status, ExecutionStatus.Running)
                    .SetProperty(j => j.StartedAt, now)
                    .SetProperty(j => j.WorkerName, workerName)
                    .SetProperty(j => j.UpdatedAt, now), cancellationToken);
            if (claimed == 1)
            {
                return await LoadAsync(id, cancellationToken);
            }
        }

        return null;
    }

    public async Task<bool> IsCancelRequestedAsync(long jobId, CancellationToken cancellationToken) =>
        await db.ExecutionJobs.AsNoTracking().AnyAsync(j => j.ExecutionJobId == jobId && j.CancelRequested, cancellationToken);

    /// <summary>Stores the outcome and finishes the job; only a job still running is changed.</summary>
    public async Task CompleteAsync(long jobId, RunOutcome outcome, CancellationToken cancellationToken)
    {
        await db.ExecuteInTransactionAsync(async ct =>
        {
            var now = clock.GetUtcNow().UtcDateTime;
            var finished = await db.ExecutionJobs
                .Where(j => j.ExecutionJobId == jobId && j.Status == ExecutionStatus.Running)
                .ExecuteUpdateAsync(set => set
                    .SetProperty(j => j.Status, outcome.Status)
                    .SetProperty(j => j.FinishedAt, now)
                    .SetProperty(j => j.UpdatedAt, now), ct);
            if (finished == 0)
            {
                return;
            }

            db.ExecutionResults.Add(new ExecutionResult
            {
                ExecutionJobId = jobId,
                ExitCode = outcome.ExitCode,
                DurationMs = outcome.DurationMs,
                Stdout = outcome.Stdout,
                Stderr = outcome.Stderr,
                StdoutTruncated = outcome.StdoutTruncated,
                StderrTruncated = outcome.StderrTruncated,
            });
            await db.SaveChangesAsync(ct);
        }, cancellationToken);
    }

    /// <summary>
    /// Fails jobs left running past their timeout plus <paramref name="grace"/> (a worker that crashed or restarted).
    /// Returns how many were failed.
    /// </summary>
    public async Task<int> RecoverStaleAsync(TimeSpan grace, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var running = await db.ExecutionJobs.AsNoTracking()
            .Where(j => j.Status == ExecutionStatus.Running)
            .Select(j => new { j.ExecutionJobId, j.StartedAt, j.TimeoutMs })
            .ToListAsync(cancellationToken);
        var stale = running.Where(j => j.StartedAt is null || j.StartedAt.Value.AddMilliseconds(j.TimeoutMs) + grace < now).ToList();
        foreach (var job in stale)
        {
            await CompleteAsync(
                job.ExecutionJobId,
                new RunOutcome(ExecutionStatus.Failed, null, 0, string.Empty, false, LostWorkerMessage, false),
                cancellationToken);
        }

        return stale.Count;
    }

    private async Task<ClaimedJob> LoadAsync(long id, CancellationToken cancellationToken)
    {
        var job = await db.ExecutionJobs.AsNoTracking().SingleAsync(j => j.ExecutionJobId == id, cancellationToken);
        var runtime = RuntimeCatalog.Get(job.Runtime);
        var files = JsonSerializer.Deserialize<List<RunFile>>(job.FilesJson, ExecutionService.FilesJson) ?? [];
        var limits = runtime.Limits with { TimeoutMs = job.TimeoutMs, MemoryMb = job.MemoryLimitMb, Cpus = job.CpuLimit };
        return new ClaimedJob(job.ExecutionJobId, job.Uid, new RunRequest("codeatlas-run-" + job.Uid.ToString("N"), runtime, files, job.EntryPath, limits));
    }
}
