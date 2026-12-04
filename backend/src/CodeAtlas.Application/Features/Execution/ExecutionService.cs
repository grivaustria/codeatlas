using System.Text.Json;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Versions;
using CodeAtlas.Domain.Execution;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace CodeAtlas.Application.Features.Execution;

/// <summary>
/// The API side of server-side runs (FR-RUN-04, D-47): it only enqueues, reads and cancels. It never runs code;
/// a separate worker claims the job and runs it in a container (D-48). Runs belong to the user who started them.
/// </summary>
public sealed class ExecutionService(IAppDbContext db, IRequestContext request, TimeProvider clock, IOptions<ExecutionOptions> options)
{
    /// <summary>Queued plus running jobs one user may have at a time.</summary>
    public const int MaxActivePerUser = 3;

    internal static readonly JsonSerializerOptions FilesJson = new(JsonSerializerDefaults.Web);

    /// <summary>Whether this deployment accepts new runs (D-58).</summary>
    public RunAvailabilityDto Availability() => new(options.Value.Enabled);

    /// <summary>Runs the workspace's saved files (unsaved drafts are not part of the run).</summary>
    public async Task<RunDto> RunWorkspaceAsync(Guid workspaceUid, CancellationToken cancellationToken)
    {
        EnsureEnabled();
        var workspace = await db.EditorWorkspaces.AsNoTracking().Include(w => w.Files)
            .SingleOrDefaultAsync(w => w.Uid == workspaceUid && w.IsActive, cancellationToken) ?? throw ApiException.NotFound("Workspace");
        var files = workspace.Files.OrderBy(f => f.Path, StringComparer.Ordinal).Select(f => new RunFile(f.Path, f.Content)).ToList();
        return await EnqueueAsync(files, workspace.EditorWorkspaceId, null, cancellationToken);
    }

    /// <summary>Runs a stored version (<c>current</c> allowed).</summary>
    public async Task<RunDto> RunVersionAsync(Guid assetUid, string version, CancellationToken cancellationToken)
    {
        EnsureEnabled();
        var rows = db.AssetVersions.AsNoTracking().Include(v => v.Files).Where(v => v.Asset!.Uid == assetUid && v.Asset.IsActive);
        rows = string.Equals(version, VersionService.Current, StringComparison.OrdinalIgnoreCase)
            ? rows.Where(v => v.Asset!.CurrentVersionId == v.AssetVersionId)
            : rows.Where(v => v.Version == version);
        var stored = await rows.SingleOrDefaultAsync(cancellationToken) ?? throw ApiException.NotFound("Version");
        var files = stored.Files.OrderBy(f => f.Path, StringComparer.Ordinal).Select(f => new RunFile(f.Path, f.Content)).ToList();
        return await EnqueueAsync(files, null, stored.AssetVersionId, cancellationToken);
    }

    public async Task<RunDto> GetAsync(Guid runUid, CancellationToken cancellationToken) =>
        ToDto(await OwnAsync(runUid, cancellationToken));

    /// <summary>A queued job is cancelled at once; a running one is stopped by the worker at its next check.</summary>
    public async Task<RunDto> CancelAsync(Guid runUid, CancellationToken cancellationToken)
    {
        var job = await OwnAsync(runUid, cancellationToken);
        var now = clock.GetUtcNow().UtcDateTime;
        var cancelled = await db.ExecutionJobs
            .Where(j => j.ExecutionJobId == job.ExecutionJobId && j.Status == ExecutionStatus.Queued)
            .ExecuteUpdateAsync(set => set
                .SetProperty(j => j.Status, ExecutionStatus.Cancelled)
                .SetProperty(j => j.CancelRequested, true)
                .SetProperty(j => j.FinishedAt, now)
                .SetProperty(j => j.UpdatedAt, now)
                .SetProperty(j => j.UpdatedBy, request.UserId), cancellationToken);
        if (cancelled == 0)
        {
            await db.ExecutionJobs
                .Where(j => j.ExecutionJobId == job.ExecutionJobId && j.Status == ExecutionStatus.Running)
                .ExecuteUpdateAsync(set => set
                    .SetProperty(j => j.CancelRequested, true)
                    .SetProperty(j => j.UpdatedAt, now)
                    .SetProperty(j => j.UpdatedBy, request.UserId), cancellationToken);
        }

        return await GetAsync(runUid, cancellationToken);
    }

    /// <summary>With runs off, nothing is queued: no worker would ever claim the job.</summary>
    private void EnsureEnabled()
    {
        if (!options.Value.Enabled)
        {
            throw new ApiException(503, ErrorCodes.ExecutionDisabled, "Server runs are off on this deployment. Browser previews still work.");
        }
    }

    private async Task<RunDto> EnqueueAsync(List<RunFile> files, int? workspaceId, int? versionId, CancellationToken cancellationToken)
    {
        var plan = RuntimeCatalog.Plan(files);
        var userId = request.UserId;
        var active = await db.ExecutionJobs.CountAsync(
            j => j.CreatedBy == userId && (j.Status == ExecutionStatus.Queued || j.Status == ExecutionStatus.Running), cancellationToken);
        if (active >= MaxActivePerUser)
        {
            throw new ApiException(429, ErrorCodes.TooManyRequests,
                "You already have " + MaxActivePerUser + " runs queued or running; wait for one to finish or cancel it.");
        }

        var limits = plan.Runtime.Limits;
        var job = new ExecutionJob
        {
            EditorWorkspaceId = workspaceId,
            AssetVersionId = versionId,
            Runtime = plan.Runtime.Name,
            Status = ExecutionStatus.Queued,
            FilesJson = JsonSerializer.Serialize(files, FilesJson),
            EntryPath = plan.EntryPath,
            TimeoutMs = limits.TimeoutMs,
            MemoryLimitMb = limits.MemoryMb,
            CpuLimit = limits.Cpus,
            QueuedAt = clock.GetUtcNow().UtcDateTime,
        };
        db.ExecutionJobs.Add(job);
        await db.SaveChangesAsync(cancellationToken);
        return ToDto(job);
    }

    private async Task<ExecutionJob> OwnAsync(Guid runUid, CancellationToken cancellationToken)
    {
        var userId = request.UserId;
        return await db.ExecutionJobs.AsNoTracking().Include(j => j.Result)
            .SingleOrDefaultAsync(j => j.Uid == runUid && j.CreatedBy == userId, cancellationToken) ?? throw ApiException.NotFound("Run");
    }

    internal static RunDto ToDto(ExecutionJob job) =>
        new(
            job.Uid,
            job.Runtime,
            job.Status,
            job.EntryPath,
            job.TimeoutMs,
            job.QueuedAt,
            job.StartedAt,
            job.FinishedAt,
            job.CancelRequested,
            job.Result is { } r ? new RunResultDto(r.ExitCode, r.DurationMs, r.Stdout, r.Stderr, r.StdoutTruncated, r.StderrTruncated) : null);
}
