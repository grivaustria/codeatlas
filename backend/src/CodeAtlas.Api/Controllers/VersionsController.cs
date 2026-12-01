using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Versions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

[Route("api/assets/{uid:guid}/versions")]
public sealed class VersionsController(VersionService service) : ApiControllerBase
{
    // Anonymous (D-09): visitors read the history of Public assets; the service enforces visibility.
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<VersionSummaryDto>>>> List(Guid uid, [FromQuery] PagedQuery query, CancellationToken cancellationToken)
    {
        var result = await service.ListAsync(uid, query, cancellationToken);
        return Paged(result.Page, result.Sort, result.Filters);
    }

    // Anonymous (D-09): comparing two Public versions shows only what reading them already shows.
    [HttpGet("compare")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<VersionDiffEntryDto>>>> Compare(Guid uid, [FromQuery] CompareQuery query, CancellationToken cancellationToken) =>
        Envelope(await service.CompareAsync(uid, query, cancellationToken));

    // Anonymous (D-09): source, docs and examples of Public assets are the point of the public library.
    [HttpGet("{version}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<VersionDetailDto>>> Get(Guid uid, string version, CancellationToken cancellationToken) =>
        Envelope(await service.GetAsync(uid, version, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<ApiResponse<VersionDetailDto>>> Create(Guid uid, VersionInput body, CancellationToken cancellationToken) =>
        Created(await service.CreateAsync(uid, body, cancellationToken));

    /// <summary>Restores a version as a new current one (D-41).</summary>
    [HttpPost("{version}/restore")]
    public async Task<ActionResult<ApiResponse<VersionDetailDto>>> Restore(Guid uid, string version, RestoreInput body, CancellationToken cancellationToken) =>
        Created(await service.RestoreAsync(uid, version, body, cancellationToken));
}
