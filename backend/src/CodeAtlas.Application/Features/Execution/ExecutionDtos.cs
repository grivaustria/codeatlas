namespace CodeAtlas.Application.Features.Execution;

/// <summary>The output of a finished run; untrusted text, shown as text only.</summary>
public sealed record RunResultDto(
    int? ExitCode,
    int DurationMs,
    string Stdout,
    string Stderr,
    bool StdoutTruncated,
    bool StderrTruncated);

/// <summary>A run and, once finished, its result (D-47).</summary>
public sealed record RunDto(
    Guid Uid,
    string Runtime,
    string Status,
    string? EntryPath,
    int TimeoutMs,
    DateTime QueuedAt,
    DateTime? StartedAt,
    DateTime? FinishedAt,
    bool CancelRequested,
    RunResultDto? Result);

/// <summary>Whether this deployment accepts server-side runs (D-58).</summary>
public sealed record RunAvailabilityDto(bool Enabled);
