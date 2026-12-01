using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Application.Features.ImportExport;
using CodeAtlas.Application.Features.Versions;
using CodeAtlas.Application.Features.Workspaces;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

/// <summary>Editor workspaces (FR-EDIT-04, D-20…D-23). Owner only: drafts are never public.</summary>
[Route("api")]
public sealed class WorkspacesController(WorkspaceService service, ExportService exports) : ApiControllerBase
{
    /// <summary>The workspace's saved files as a ZIP (D-46, the toolbar's Download ZIP); unsaved drafts are not included.</summary>
    [HttpGet("workspaces/{uid:guid}/export")]
    [Produces("application/zip", "application/json")]
    public async Task<IActionResult> Export(Guid uid, CancellationToken cancellationToken)
    {
        var file = await exports.WorkspaceAsync(uid, cancellationToken);
        return File(file.Content, file.ContentType, file.FileName);
    }

    /// <summary>Opens the asset's workspace, creating it from the current version on first use.</summary>
    [HttpPost("assets/{uid:guid}/workspace")]
    public async Task<ActionResult<ApiResponse<WorkspaceDto>>> OpenForAsset(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.OpenForAssetAsync(uid, cancellationToken));

    /// <summary>Scratch projects (D-35); <c>archived=true</c> lists archived ones.</summary>
    [HttpGet("workspaces")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<ScratchSummaryDto>>>> ListScratch([FromQuery] ScratchQuery query, CancellationToken cancellationToken) =>
        Envelope(await service.ListScratchAsync(query, cancellationToken));

    [HttpPost("workspaces")]
    public async Task<ActionResult<ApiResponse<WorkspaceDto>>> CreateScratch(ScratchCreateInput body, CancellationToken cancellationToken) =>
        Created(await service.CreateScratchAsync(body, cancellationToken));

    [HttpPut("workspaces/{uid:guid}/name")]
    public async Task<ActionResult<ApiResponse<WorkspaceDto>>> Rename(Guid uid, WorkspaceNameInput body, CancellationToken cancellationToken) =>
        Envelope(await service.RenameAsync(uid, body, cancellationToken));

    [HttpPost("workspaces/{uid:guid}/archive")]
    public async Task<ActionResult<ApiResponse<ScratchSummaryDto>>> Archive(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetScratchActiveAsync(uid, false, cancellationToken));

    [HttpPost("workspaces/{uid:guid}/restore")]
    public async Task<ActionResult<ApiResponse<ScratchSummaryDto>>> Restore(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetScratchActiveAsync(uid, true, cancellationToken));

    /// <summary>Registers a new asset from the scratch project's saved files (D-36).</summary>
    [HttpPost("workspaces/{uid:guid}/promote")]
    public async Task<ActionResult<ApiResponse<AssetDto>>> Promote(Guid uid, PromoteInput body, CancellationToken cancellationToken) =>
        Created(await service.PromoteAsync(uid, body, cancellationToken));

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

    /// <summary>Saves the workspace's saved files as the asset's next version (D-38).</summary>
    [HttpPost("workspaces/{uid:guid}/versions")]
    public async Task<ActionResult<ApiResponse<VersionDetailDto>>> CreateVersion(Guid uid, WorkspaceVersionInput body, CancellationToken cancellationToken) =>
        Created(await service.CreateVersionAsync(uid, body, cancellationToken));

    [HttpPost("workspaces/{uid:guid}/reset")]
    public async Task<ActionResult<ApiResponse<WorkspaceDto>>> Reset(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.ResetAsync(uid, cancellationToken));
}
