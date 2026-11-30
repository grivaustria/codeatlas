using System.ComponentModel.DataAnnotations;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Common.Text;
using CodeAtlas.Domain.Assets;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Assets;

public sealed record CodeName(string Code, string Name);

public sealed record UidName(Guid Uid, string Name);

public sealed record AssetDto(
    Guid Uid,
    string Slug,
    string Name,
    string Summary,
    string Visibility,
    CodeName Type,
    UidName? Category,
    CodeName? Technology,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    bool IsActive);

public sealed record AssetInput(
    [Required, MaxLength(120)] string Name,
    [Required, MaxLength(500)] string Summary,
    [Required, MaxLength(32)] string TypeCode,
    Guid? CategoryUid,
    [MaxLength(32)] string? TechnologyCode,
    [Required, RegularExpression("^(Private|Public)$", ErrorMessage = "Use Private or Public.")] string Visibility);

public sealed class AssetQuery : PagedQuery
{
    /// <summary>Asset type code, e.g. <c>component</c>.</summary>
    public string? Type { get; set; }

    public Guid? Category { get; set; }

    /// <summary>Technology code, e.g. <c>react</c>.</summary>
    public string? Technology { get; set; }

    /// <summary>Owner only: <c>Private</c> or <c>Public</c>.</summary>
    public string? Visibility { get; set; }
}

/// <summary>
/// Asset metadata (Phase 1). Anonymous callers only ever see active, Public assets: the filter is
/// applied here on the server, whatever the query says (D-09).
/// </summary>
public sealed class AssetService(IAppDbContext db, IRequestContext request)
{
    private static readonly SortMap<Asset> Sorts = new SortMap<Asset>("-updatedAt", a => a.AssetId)
        .Add("name", a => a.Name)
        .Add("createdAt", a => a.CreatedAt)
        .Add("updatedAt", a => a.UpdatedAt ?? a.CreatedAt);

    public async Task<ListResult<AssetDto>> ListAsync(AssetQuery query, CancellationToken cancellationToken)
    {
        var sort = Sorts.Parse(query.Sort);
        var owner = request.IsSignedIn();
        var active = owner ? query.IsActive ?? true : true;
        var visibility = owner ? query.Visibility : AssetVisibility.Public;
        var rows = Visible().Where(a => a.IsActive == active);
        if (visibility is not null)
        {
            rows = rows.Where(a => a.Visibility == visibility);
        }

        if (!string.IsNullOrWhiteSpace(query.Type))
        {
            rows = rows.Where(a => a.AssetType!.Code == query.Type);
        }

        if (query.Category is { } categoryUid)
        {
            rows = rows.Where(a => a.Category != null && a.Category.Uid == categoryUid);
        }

        if (!string.IsNullOrWhiteSpace(query.Technology))
        {
            rows = rows.Where(a => a.Technology != null && a.Technology.Code == query.Technology);
        }

        if (query.SearchLower.Length > 0)
        {
            rows = rows.Where(a => a.Name.ToLower().Contains(query.SearchLower) || a.Summary.ToLower().Contains(query.SearchLower));
        }

        var page = await Project(rows.ApplySort(sort)).ToPagedAsync(query.EffectivePage, query.EffectivePageSize, cancellationToken);
        var filters = Filters.Of(
            ("search", query.Search), ("type", query.Type), ("category", query.Category), ("technology", query.Technology),
            ("visibility", owner ? query.Visibility : AssetVisibility.Public), ("isActive", active));
        return new ListResult<AssetDto>(page, sort.Normalized, filters);
    }

    /// <summary>By uid or slug.</summary>
    public async Task<AssetDto> GetAsync(string slugOrUid, CancellationToken cancellationToken)
    {
        var rows = Guid.TryParse(slugOrUid, out var uid)
            ? Visible().Where(a => a.Uid == uid)
            : Visible().Where(a => a.Slug == slugOrUid && a.IsActive);
        return await Project(rows).SingleOrDefaultAsync(cancellationToken) ?? throw ApiException.NotFound("Asset");
    }

    public async Task<AssetDto> CreateAsync(AssetInput input, CancellationToken cancellationToken)
    {
        var entity = new Asset();
        await ApplyAsync(entity, input, cancellationToken);
        db.Assets.Add(entity);
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid.ToString(), cancellationToken);
    }

    public async Task<AssetDto> UpdateAsync(Guid uid, AssetInput input, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, cancellationToken);
        await ApplyAsync(entity, input, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid.ToString(), cancellationToken);
    }

    public async Task<AssetDto> SetActiveAsync(Guid uid, bool active, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, cancellationToken);
        if (active)
        {
            entity.Slug = await UniqueSlugAsync(entity.Slug, entity.AssetId, cancellationToken);
        }

        entity.IsActive = active;
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid.ToString(), cancellationToken);
    }

    /// <summary>Everything for the owner; only active Public assets for anonymous callers.</summary>
    private IQueryable<Asset> Visible() =>
        request.IsSignedIn()
            ? db.Assets.AsNoTracking()
            : db.Assets.AsNoTracking().Where(a => a.IsActive && a.Visibility == AssetVisibility.Public);

    internal static IQueryable<AssetDto> Project(IQueryable<Asset> rows) =>
        rows.Select(a => new AssetDto(
            a.Uid,
            a.Slug,
            a.Name,
            a.Summary,
            a.Visibility,
            new CodeName(a.AssetType!.Code, a.AssetType.Name),
            a.Category == null ? null : new UidName(a.Category.Uid, a.Category.Name),
            a.Technology == null ? null : new CodeName(a.Technology.Code, a.Technology.Name),
            a.CreatedAt,
            a.UpdatedAt,
            a.IsActive));

    private async Task ApplyAsync(Asset entity, AssetInput input, CancellationToken cancellationToken)
    {
        var type = await db.AssetTypes.SingleOrDefaultAsync(t => t.Code == input.TypeCode && t.IsActive, cancellationToken)
            ?? throw ApiException.Validation("TypeCode: no active asset type has the code '" + input.TypeCode + "'.");

        int? categoryId = null;
        if (input.CategoryUid is { } categoryUid)
        {
            categoryId = (await db.Categories.SingleOrDefaultAsync(c => c.Uid == categoryUid && c.IsActive, cancellationToken)
                ?? throw ApiException.Validation("CategoryUid: the category does not exist or is archived.")).CategoryId;
        }

        int? technologyId = null;
        if (!string.IsNullOrWhiteSpace(input.TechnologyCode))
        {
            technologyId = (await db.Technologies.SingleOrDefaultAsync(t => t.Code == input.TechnologyCode && t.IsActive, cancellationToken)
                ?? throw ApiException.Validation("TechnologyCode: no active technology has the code '" + input.TechnologyCode + "'.")).TechnologyId;
        }

        var name = input.Name.Trim();
        if (entity.AssetId == 0 || !string.Equals(entity.Name, name, StringComparison.Ordinal))
        {
            entity.Slug = await UniqueSlugAsync(SlugGenerator.Slugify(name), entity.AssetId, cancellationToken);
        }

        entity.Name = name;
        entity.Summary = input.Summary.Trim();
        entity.AssetTypeId = type.AssetTypeId;
        entity.CategoryId = categoryId;
        entity.TechnologyId = technologyId;
        entity.Visibility = input.Visibility;
    }

    private async Task<string> UniqueSlugAsync(string slug, int exceptId, CancellationToken cancellationToken)
    {
        var taken = await db.Assets
            .Where(a => a.IsActive && a.AssetId != exceptId && (a.Slug == slug || a.Slug.StartsWith(slug + "-")))
            .Select(a => a.Slug).ToListAsync(cancellationToken);
        return SlugGenerator.MakeUnique(slug, taken);
    }

    private async Task<Asset> FindAsync(Guid uid, CancellationToken cancellationToken) =>
        await db.Assets.SingleOrDefaultAsync(a => a.Uid == uid, cancellationToken) ?? throw ApiException.NotFound("Asset");
}
