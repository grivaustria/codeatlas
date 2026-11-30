using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Search;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

[Route("api/[controller]")]
public sealed class SearchController(SearchService service) : ApiControllerBase
{
    // Anonymous (D-09): the Ctrl+K palette works for visitors; the service returns Public assets only to them.
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<SearchHit>>>> Search([FromQuery] string? q, CancellationToken cancellationToken) =>
        Envelope(await service.SearchAsync(q, cancellationToken));
}
