using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Workspaces;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

/// <summary>Editor workspaces (FR-EDIT-04, D-20…D-23). Owner only: drafts are never public.</summary>
[Route("api")]
public sealed class WorkspacesController(WorkspaceService service) : ApiControllerBase
{
    /// <summary>Opens the asset's workspace, creating it from the current version on first use.</summary>
    [HttpPost("assets/{uid:guid}/workspace")]
    public async Task<ActionResult<ApiResponse<WorkspaceDto>>> OpenForAsset(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.OpenForAssetAsync(uid, cancellationToken));

    [HttpGet("workspaces/{uid:guid}")]
    public async Task<ActionResult<ApiResponse<WorkspaceDto>>> Get(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.GetAsync(uid, cancellationToken));

    [HttpPut("workspaces/{uid:guid}/files")]
    public async Task<ActionResult<ApiResponse<WorkspaceDto>>> SaveFiles(Guid uid, WorkspaceSaveInput body, CancellationToken cancellationToken) =>
        Envelope(await service.SaveAsync(uid, body, cancellationToken));

    [HttpPut("workspaces/{uid:guid}/session")]
    public async Task<ActionResult<ApiResponse<WorkspaceSessionDto>>> SaveSession(Guid uid, WorkspaceSessionInput body, CancellationToken cancellationToken) =>
        Envelope(await service.SaveSessionAsync(uid, body, cancellationToken));

    [HttpPut("workspaces/{uid:guid}/template")]
    public async Task<ActionResult<ApiResponse<WorkspaceDto>>> SetTemplate(Guid uid, WorkspaceTemplateInput body, CancellationToken cancellationToken) =>
        Envelope(await service.SetTemplateAsync(uid, body, cancellationToken));

    [HttpPost("workspaces/{uid:guid}/reset")]
    public async Task<ActionResult<ApiResponse<WorkspaceDto>>> Reset(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.ResetAsync(uid, cancellationToken));
}
