using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Application.Features.Dashboard;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

// Reads are anonymous (D-01, D-09): visitors browse Public assets; the service filters to active Public
// rows for them on the server. Every write needs the owner token.

[Route("api/[controller]")]
public sealed class AssetsController(AssetService service) : ApiControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<AssetDto>>>> List([FromQuery] AssetQuery query, CancellationToken cancellationToken)
    {
        var result = await service.ListAsync(query, cancellationToken);
        return Paged(result.Page, result.Sort, result.Filters);
    }

    [HttpGet("{slugOrUid}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<AssetDto>>> Get(string slugOrUid, CancellationToken cancellationToken) =>
        Envelope(await service.GetAsync(slugOrUid, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<ApiResponse<AssetDto>>> Create(AssetInput body, CancellationToken cancellationToken) =>
        Created(await service.CreateAsync(body, cancellationToken));

    [HttpPut("{uid:guid}")]
    public async Task<ActionResult<ApiResponse<AssetDto>>> Update(Guid uid, AssetInput body, CancellationToken cancellationToken) =>
        Envelope(await service.UpdateAsync(uid, body, cancellationToken));

    [HttpPut("{uid:guid}/tags")]
    public async Task<ActionResult<ApiResponse<AssetDto>>> SetTags(Guid uid, AssetTagsInput body, CancellationToken cancellationToken) =>
        Envelope(await service.SetTagsAsync(uid, body, cancellationToken));

    [HttpPost("{uid:guid}/archive")]
    public async Task<ActionResult<ApiResponse<AssetDto>>> Archive(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, false, cancellationToken));

    [HttpPost("{uid:guid}/restore")]
    public async Task<ActionResult<ApiResponse<AssetDto>>> Restore(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, true, cancellationToken));
}

[Route("api/[controller]")]
public sealed class DashboardController(DashboardService service) : ApiControllerBase
{
    // Anonymous: the start page shows Public counts to visitors; the owner gets everything.
    [HttpGet("summary")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<DashboardSummary>>> Summary(CancellationToken cancellationToken) =>
        Envelope(await service.GetAsync(cancellationToken));
}
