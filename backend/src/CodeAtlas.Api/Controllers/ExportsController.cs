using CodeAtlas.Application.Features.ImportExport;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

/// <summary>Collection export (FR-IO-02, D-46): several assets' current versions in one ZIP. Owner only.</summary>
[Route("api/exports")]
public sealed class ExportsController(ExportService service) : ApiControllerBase
{
    [HttpPost("assets")]
    [Produces("application/zip", "application/json")]
    public async Task<IActionResult> Assets(ExportCollectionInput body, CancellationToken cancellationToken)
    {
        var file = await service.CollectionAsync(body, cancellationToken);
        return File(file.Content, file.ContentType, file.FileName);
    }
}
