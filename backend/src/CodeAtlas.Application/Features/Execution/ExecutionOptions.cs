namespace CodeAtlas.Application.Features.Execution;

/// <summary>
/// Server-side runs on this deployment (D-58). Off where no worker runs (production until a dedicated worker host
/// exists, D-52): the API then refuses new runs instead of queueing jobs nothing will claim.
/// </summary>
public sealed class ExecutionOptions
{
    public const string Section = "Execution";

    public bool Enabled { get; set; } = true;
}
