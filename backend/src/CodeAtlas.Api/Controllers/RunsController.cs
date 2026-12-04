using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Execution;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

/// <summary>
/// Server-side runs (FR-RUN-04, D-47). Owner only. The API enqueues and reads; it never runs code (D-06): a
/// separate worker runs each job in a throw-away container (D-48). Clients poll <c>GET /runs/{uid}</c>.
/// </summary>
[Route("api")]
public sealed class RunsController(ExecutionService service) : ApiControllerBase
{
    /// <summary>Whether this deployment accepts runs (D-58). Anonymous: reveals one flag, so the editor can say why Run is off.</summary>
    [HttpGet("runs/availability")]
    [AllowAnonymous]
    public ActionResult<ApiResponse<RunAvailabilityDto>> Availability() => Envelope(service.Availability());

    /// <summary>Runs the workspace's saved files.</summary>
    [HttpPost("workspaces/{uid:guid}/runs")]
    public async Task<ActionResult<ApiResponse<RunDto>>> RunWorkspace(Guid uid, CancellationToken cancellationToken) =>
        Created(await service.RunWorkspaceAsync(uid, cancellationToken));

    /// <summary>Runs a stored version (<c>current</c> allowed).</summary>
    [HttpPost("assets/{uid:guid}/versions/{version}/runs")]
    public async Task<ActionResult<ApiResponse<RunDto>>> RunVersion(Guid uid, string version, CancellationToken cancellationToken) =>
        Created(await service.RunVersionAsync(uid, version, cancellationToken));

    [HttpGet("runs/{uid:guid}")]
    public async Task<ActionResult<ApiResponse<RunDto>>> Get(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.GetAsync(uid, cancellationToken));

    [HttpPost("runs/{uid:guid}/cancel")]
    public async Task<ActionResult<ApiResponse<RunDto>>> Cancel(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.CancelAsync(uid, cancellationToken));
}
