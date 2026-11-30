using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Tags;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

[Route("api/[controller]")]
public sealed class TagsController(TagService service) : ApiControllerBase
{
    // Anonymous (D-16): the public library filters by tag; visitors only get tags used by Public assets.
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<TagDto>>>> List([FromQuery] PagedQuery query, CancellationToken cancellationToken)
    {
        var result = await service.ListAsync(query, cancellationToken);
        return Paged(result.Page, result.Sort, result.Filters);
    }

    // Anonymous (D-16): same visibility rule as the list.
    [HttpGet("{uid:guid}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<TagDto>>> Get(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.GetAsync(uid, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<ApiResponse<TagDto>>> Create(TagInput body, CancellationToken cancellationToken) =>
        Created(await service.CreateAsync(body, cancellationToken));

    [HttpPut("{uid:guid}")]
    public async Task<ActionResult<ApiResponse<TagDto>>> Update(Guid uid, TagInput body, CancellationToken cancellationToken) =>
        Envelope(await service.UpdateAsync(uid, body, cancellationToken));

    [HttpPost("{uid:guid}/archive")]
    public async Task<ActionResult<ApiResponse<TagDto>>> Archive(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, false, cancellationToken));

    [HttpPost("{uid:guid}/restore")]
    public async Task<ActionResult<ApiResponse<TagDto>>> Restore(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, true, cancellationToken));
}
