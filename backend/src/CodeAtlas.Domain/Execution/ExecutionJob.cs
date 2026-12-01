using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Common;
using CodeAtlas.Domain.Workspaces;

namespace CodeAtlas.Domain.Execution;

/// <summary>
/// One server-side run (FR-RUN-04, D-47): a queue row the API inserts and a worker claims. The files are copied
/// in at enqueue time (<see cref="FilesJson"/>), so the run is reproducible whatever happens to the drafts.
/// Code is never executed by the API; only the worker runs it, inside a throw-away container (D-48).
/// </summary>
public class ExecutionJob : AuditableEntity
{
    public long ExecutionJobId { get; set; }

    /// <summary>The workspace whose saved files run; null when a version runs.</summary>
    public int? EditorWorkspaceId { get; set; }

    public EditorWorkspace? EditorWorkspace { get; set; }

    /// <summary>The version whose files run; null when a workspace runs.</summary>
    public int? AssetVersionId { get; set; }

    public AssetVersion? AssetVersion { get; set; }

    /// <summary><see cref="ExecutionRuntime"/>.</summary>
    public string Runtime { get; set; } = string.Empty;

    /// <summary><see cref="ExecutionStatus"/>.</summary>
    public string Status { get; set; } = ExecutionStatus.Queued;

    /// <summary>The files as a JSON array of <c>{ path, content }</c>; untrusted data, redacted in the audit trail.</summary>
    public string FilesJson { get; set; } = "[]";

    /// <summary>The file the runtime starts (python, sql); null when the runtime builds every file (dotnet).</summary>
    public string? EntryPath { get; set; }

    public int TimeoutMs { get; set; }

    public int MemoryLimitMb { get; set; }

    public decimal CpuLimit { get; set; }

    public DateTime QueuedAt { get; set; }

    public DateTime? StartedAt { get; set; }

    public DateTime? FinishedAt { get; set; }

    /// <summary>The worker that claimed the job.</summary>
    public string? WorkerName { get; set; }

    /// <summary>Set by Cancel while the job runs; the worker stops the container when it sees it.</summary>
    public bool CancelRequested { get; set; }

    public ExecutionResult? Result { get; set; }
}

/// <summary>What a finished run produced. Output is capped at 1 MB per stream (D-48).</summary>
public class ExecutionResult : AuditableEntity
{
    public long ExecutionResultId { get; set; }

    public long ExecutionJobId { get; set; }

    public ExecutionJob? ExecutionJob { get; set; }

    /// <summary>The process exit code; null when the run never started (no worker image, cancelled early).</summary>
    public int? ExitCode { get; set; }

    public int DurationMs { get; set; }

    public string Stdout { get; set; } = string.Empty;

    public string Stderr { get; set; } = string.Empty;

    public bool StdoutTruncated { get; set; }

    public bool StderrTruncated { get; set; }

    /// <summary>Test results as JSON; reserved for test runners (not produced yet).</summary>
    public string? TestsJson { get; set; }
}

public static class ExecutionStatus
{
    public const string Queued = "queued";
    public const string Running = "running";
    public const string Succeeded = "succeeded";
    public const string Failed = "failed";
    public const string TimedOut = "timed-out";
    public const string Cancelled = "cancelled";

    public static readonly IReadOnlyList<string> Finished = [Succeeded, Failed, TimedOut, Cancelled];
}

public static class ExecutionRuntime
{
    public const string Dotnet = "dotnet";
    public const string Python = "python";
    public const string Sql = "sql";

    public static readonly IReadOnlyList<string> All = [Dotnet, Python, Sql];
}
