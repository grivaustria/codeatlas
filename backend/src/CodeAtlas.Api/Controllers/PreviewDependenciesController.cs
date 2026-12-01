using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Preview;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

/// <summary>The preview npm allow-list per template (D-28).</summary>
[Route("api/preview-dependencies")]
public sealed class PreviewDependenciesController(PreviewDependencyService service) : ApiControllerBase
{
    // Anonymous (D-28): previews of Public assets need the active list; visitors never see archived entries.
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<PreviewDependencyDto>>>> List([FromQuery] string? template, CancellationToken cancellationToken) =>
        Envelope(await service.ListAsync(template, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<ApiResponse<PreviewDependencyDto>>> Create(PreviewDependencyInput body, CancellationToken cancellationToken) =>
        Created(await service.CreateAsync(body, cancellationToken));

    [HttpPut("{uid:guid}")]
    public async Task<ActionResult<ApiResponse<PreviewDependencyDto>>> Update(Guid uid, PreviewDependencyInput body, CancellationToken cancellationToken) =>
        Envelope(await service.UpdateAsync(uid, body, cancellationToken));

    [HttpPost("{uid:guid}/archive")]
    public async Task<ActionResult<ApiResponse<PreviewDependencyDto>>> Archive(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, false, cancellationToken));

    [HttpPost("{uid:guid}/restore")]
    public async Task<ActionResult<ApiResponse<PreviewDependencyDto>>> Restore(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, true, cancellationToken));
}
