namespace CodeAtlas.Application.Features.Execution;

/// <summary>
/// Server-side runs on this deployment (D-58). Off unless configured (Development turns it on): where no worker runs
/// (production until a dedicated worker host exists, D-52) the API refuses new runs instead of queueing jobs nothing
/// will claim.
/// </summary>
public sealed class ExecutionOptions
{
    public const string Section = "Execution";

    public bool Enabled { get; set; }
}
