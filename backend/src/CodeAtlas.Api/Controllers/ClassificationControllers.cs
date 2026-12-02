using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.AssetTypes;
using CodeAtlas.Application.Features.Categories;
using CodeAtlas.Application.Features.Licenses;
using CodeAtlas.Application.Features.Technologies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

// Reads are anonymous (D-09): asset types, technologies and categories are reference data the public
// library pages need. Archived rows are visible to the owner only. Every write needs the owner token.

[Route("api/[controller]")]
public sealed class AssetTypesController(AssetTypeService service) : ApiControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<AssetTypeDto>>>> List([FromQuery] PagedQuery query, CancellationToken cancellationToken)
    {
        var result = await service.ListAsync(query, cancellationToken);
        return Paged(result.Page, result.Sort, result.Filters);
    }

    [HttpGet("{uid:guid}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<AssetTypeDto>>> Get(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.GetAsync(uid, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<ApiResponse<AssetTypeDto>>> Create(AssetTypeInput body, CancellationToken cancellationToken) =>
        Created(await service.CreateAsync(body, cancellationToken));

    [HttpPut("{uid:guid}")]
    public async Task<ActionResult<ApiResponse<AssetTypeDto>>> Update(Guid uid, AssetTypeInput body, CancellationToken cancellationToken) =>
        Envelope(await service.UpdateAsync(uid, body, cancellationToken));

    [HttpPost("{uid:guid}/archive")]
    public async Task<ActionResult<ApiResponse<AssetTypeDto>>> Archive(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, false, cancellationToken));

    [HttpPost("{uid:guid}/restore")]
    public async Task<ActionResult<ApiResponse<AssetTypeDto>>> Restore(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, true, cancellationToken));
}

[Route("api/[controller]")]
public sealed class TechnologiesController(TechnologyService service) : ApiControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<TechnologyDto>>>> List([FromQuery] PagedQuery query, CancellationToken cancellationToken)
    {
        var result = await service.ListAsync(query, cancellationToken);
        return Paged(result.Page, result.Sort, result.Filters);
    }

    [HttpGet("{uid:guid}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<TechnologyDto>>> Get(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.GetAsync(uid, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<ApiResponse<TechnologyDto>>> Create(TechnologyInput body, CancellationToken cancellationToken) =>
        Created(await service.CreateAsync(body, cancellationToken));

    [HttpPut("{uid:guid}")]
    public async Task<ActionResult<ApiResponse<TechnologyDto>>> Update(Guid uid, TechnologyInput body, CancellationToken cancellationToken) =>
        Envelope(await service.UpdateAsync(uid, body, cancellationToken));

    [HttpPost("{uid:guid}/archive")]
    public async Task<ActionResult<ApiResponse<TechnologyDto>>> Archive(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, false, cancellationToken));

    [HttpPost("{uid:guid}/restore")]
    public async Task<ActionResult<ApiResponse<TechnologyDto>>> Restore(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, true, cancellationToken));
}

[Route("api/[controller]")]
public sealed class CategoriesController(CategoryService service) : ApiControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<CategoryDto>>>> List([FromQuery] CategoryQuery query, CancellationToken cancellationToken)
    {
        var result = await service.ListAsync(query, cancellationToken);
        return Paged(result.Page, result.Sort, result.Filters);
    }

    [HttpGet("{uid:guid}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<CategoryDto>>> Get(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.GetAsync(uid, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<ApiResponse<CategoryDto>>> Create(CategoryInput body, CancellationToken cancellationToken) =>
        Created(await service.CreateAsync(body, cancellationToken));

    [HttpPut("{uid:guid}")]
    public async Task<ActionResult<ApiResponse<CategoryDto>>> Update(Guid uid, CategoryInput body, CancellationToken cancellationToken) =>
        Envelope(await service.UpdateAsync(uid, body, cancellationToken));

    [HttpPost("{uid:guid}/archive")]
    public async Task<ActionResult<ApiResponse<CategoryDto>>> Archive(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, false, cancellationToken));

    [HttpPost("{uid:guid}/restore")]
    public async Task<ActionResult<ApiResponse<CategoryDto>>> Restore(Guid uid, CancellationToken cancellationToken) =>
        Envelope(await service.SetActiveAsync(uid, true, cancellationToken));
}

/// <summary>Licences an asset can carry (legal programme Phase 3): read-only reference data, readable anonymously.</summary>
[Route("api/[controller]")]
public sealed class LicensesController(LicenseService service) : ApiControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<LicenseDto>>>> List([FromQuery] PagedQuery query, CancellationToken cancellationToken)
    {
        var result = await service.ListAsync(query, cancellationToken);
        return Paged(result.Page, result.Sort, result.Filters);
    }
}
