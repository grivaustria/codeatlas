using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.ImportExport;
using CodeAtlas.Application.Features.Versions;
using Microsoft.AspNetCore.Authorization;
using CodeAtlas.Api.Extensions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CodeAtlas.Api.Controllers;

[Route("api/assets/{uid:guid}/versions")]
public sealed class VersionsController(VersionService service, ExportService exports) : ApiControllerBase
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
    [EnableRateLimiting(PublicRateLimit.Policy)]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<VersionDiffEntryDto>>>> Compare(Guid uid, [FromQuery] CompareQuery query, CancellationToken cancellationToken) =>
        Envelope(await service.CompareAsync(uid, query, cancellationToken));

    // Anonymous (D-09): source, docs and examples of Public assets are the point of the public library.
    [HttpGet("{version}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<VersionDetailDto>>> Get(Guid uid, string version, CancellationToken cancellationToken) =>
        Envelope(await service.GetAsync(uid, version, cancellationToken));

    // Anonymous (D-09, D-46): an export holds exactly what reading the version shows; the services enforce visibility.
    /// <summary>Downloads the version as a ZIP in the import format; <c>part=docs</c> for the documentation only.</summary>
    [HttpGet("{version}/export")]
    [AllowAnonymous]
    [EnableRateLimiting(PublicRateLimit.Policy)]
    [Produces("application/zip", "application/json")]
    public async Task<IActionResult> Export(Guid uid, string version, [FromQuery] string? part, CancellationToken cancellationToken)
    {
        var file = await exports.VersionAsync(uid, version, part, cancellationToken);
        return File(file.Content, file.ContentType, file.FileName);
    }

    // Anonymous (D-09, D-50): the package holds what reading the version shows; the services enforce visibility.
    /// <summary>Downloads the version as a source npm package (<c>.tgz</c>); never compiled, never published.</summary>
    [HttpGet("{version}/npm-package")]
    [AllowAnonymous]
    [EnableRateLimiting(PublicRateLimit.Policy)]
    [Produces("application/gzip", "application/json")]
    public async Task<IActionResult> NpmPackage(Guid uid, string version, CancellationToken cancellationToken)
    {
        var file = await exports.NpmPackageAsync(uid, version, cancellationToken);
        return File(file.Content, file.ContentType, file.FileName);
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<VersionDetailDto>>> Create(Guid uid, VersionInput body, CancellationToken cancellationToken) =>
        Created(await service.CreateAsync(uid, body, cancellationToken));

    /// <summary>Restores a version as a new current one (D-41).</summary>
    [HttpPost("{version}/restore")]
    public async Task<ActionResult<ApiResponse<VersionDetailDto>>> Restore(Guid uid, string version, RestoreInput body, CancellationToken cancellationToken) =>
        Created(await service.RestoreAsync(uid, version, body, cancellationToken));
}
