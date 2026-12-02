using System.ComponentModel.DataAnnotations;
using System.Globalization;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Common.Text;
using CodeAtlas.Application.Features.Versions;
using CodeAtlas.Domain.Assets;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Assets;

public sealed record CodeName(string Code, string Name);

public sealed record UidName(Guid Uid, string Name);

public sealed record TagRef(string Slug, string Name);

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
    bool IsActive,
    IReadOnlyList<TagRef> Tags,
    string? CurrentVersion,
    int ViewCount,
    bool IsFavorite,
    AssetLicenseDto? License,
    string? CopyrightHolder,
    int? CopyrightYear);

/// <summary>The licence shown on an asset; null on the asset = not yet confirmed (shown as all rights reserved).</summary>
public sealed record AssetLicenseDto(string Code, string? SpdxId, string Name, string Summary, string Requirements, string? FullTextUrl);

public sealed record AssetInput(
    [Required, MaxLength(120)] string Name,
    [Required, MaxLength(500)] string Summary,
    [Required, MaxLength(32)] string TypeCode,
    Guid? CategoryUid,
    [MaxLength(32)] string? TechnologyCode,
    [Required, RegularExpression("^(Private|Public)$", ErrorMessage = "Use Private or Public.")] string Visibility,
    [MaxLength(40)] string? LicenseCode = null,
    [MaxLength(200)] string? CopyrightHolder = null,
    [Range(1970, 9999)] int? CopyrightYear = null);

public sealed record AssetTagsInput([Required, MaxLength(AssetService.MaxTags)] IReadOnlyList<Guid> TagUids);

public sealed class AssetQuery : PagedQuery
{
    /// <summary>Asset type code, e.g. <c>component</c>.</summary>
    public string? Type { get; set; }

    public Guid? Category { get; set; }

    /// <summary>Technology code, e.g. <c>react</c>.</summary>
    public string? Technology { get; set; }

    /// <summary>Owner only: <c>Private</c> or <c>Public</c>.</summary>
    public string? Visibility { get; set; }

    /// <summary>Comma-separated tag slugs; an asset must carry every one of them.</summary>
    public string? Tag { get; set; }

    /// <summary>Only assets whose current version has documentation (the Documentation page).</summary>
    public bool? HasDocs { get; set; }

    public IReadOnlyList<string> TagSlugs =>
        (Tag ?? string.Empty).Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(t => t.ToLowerInvariant()).Distinct().ToList();
}

/// <summary>
/// Asset metadata (Phase 1). Anonymous callers only ever see active, Public assets: the filter is
/// applied here on the server, whatever the query says (D-09).
/// </summary>
public sealed class AssetService(IAppDbContext db, IRequestContext request, TimeProvider clock)
{
    public const int MaxTags = 20;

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

        if (query.HasDocs is true)
        {
            rows = rows.Where(a => a.CurrentVersion != null && a.CurrentVersion.Documentation.Any());
        }

        foreach (var slug in query.TagSlugs)
        {
            rows = rows.Where(a => a.AssetTags.Any(t => t.Tag!.Slug == slug && t.Tag.IsActive));
        }

        if (query.SearchLower.Length > 0)
        {
            var term = query.SearchLower;
            rows = rows.Where(a => a.Name.ToLower().Contains(term) || a.Summary.ToLower().Contains(term)
                || a.AssetTags.Any(t => t.Tag!.IsActive && t.Tag.Name.ToLower().Contains(term)));
        }

        var page = await Project(rows.ApplySort(sort)).ToPagedAsync(query.EffectivePage, query.EffectivePageSize, cancellationToken);
        var filters = Filters.Of(
            ("search", query.Search), ("type", query.Type), ("category", query.Category), ("technology", query.Technology),
            ("visibility", owner ? query.Visibility : AssetVisibility.Public), ("tag", query.Tag), ("hasDocs", query.HasDocs), ("isActive", active));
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

    /// <summary>Registers the asset with an empty version 1.0.0 as its current version (FR-VER-01).</summary>
    public async Task<AssetDto> CreateAsync(AssetInput input, CancellationToken cancellationToken)
    {
        var entity = new Asset();
        await ApplyAsync(entity, input, cancellationToken);
        await RegisterAsync(entity, "Registered", VersionSnapshot.Empty, new Dictionary<Guid, int>(), cancellationToken);
        return await GetAsync(entity.Uid.ToString(), cancellationToken);
    }

    /// <summary>
    /// Inserts a new asset and its version 1.0.0 in one transaction. Asset and version reference each other,
    /// so the current-version pointer is set by a second, direct update (the inserts carry the audit trail).
    /// </summary>
    /// <remarks><paramref name="attach"/> runs before the save, so a related change (a promoted workspace) shares the transaction.</remarks>
    public async Task RegisterAsync(
        Asset entity,
        string description,
        VersionSnapshot snapshot,
        IReadOnlyDictionary<Guid, int> dependencyIds,
        CancellationToken cancellationToken,
        Action<AssetVersion>? attach = null)
    {
        await db.ExecuteInTransactionAsync(async ct =>
        {
            db.Assets.Add(entity);
            var version = VersionService.NewVersion(entity, SemanticVersion.Initial, description, snapshot, dependencyIds);
            db.AssetVersions.Add(version);
            attach?.Invoke(version);
            await db.SaveChangesAsync(ct);
            await db.Assets.Where(a => a.AssetId == entity.AssetId)
                .ExecuteUpdateAsync(set => set.SetProperty(a => a.CurrentVersionId, version.AssetVersionId), ct);
        }, cancellationToken);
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

    /// <summary>
    /// Replaces the asset's active tags with <paramref name="input"/>. Assignments of archived tags are kept
    /// (they reappear when the tag is restored). Tags are metadata: no new version.
    /// </summary>
    public async Task<AssetDto> SetTagsAsync(Guid uid, AssetTagsInput input, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, cancellationToken);
        var wanted = input.TagUids.Distinct().ToList();
        var tags = await db.Tags.Where(t => wanted.Contains(t.Uid) && t.IsActive).ToListAsync(cancellationToken);
        if (tags.Count != wanted.Count)
        {
            throw ApiException.Validation("TagUids: one or more tags do not exist or are archived.");
        }

        var current = await db.AssetTags.Where(at => at.AssetId == entity.AssetId && at.Tag!.IsActive).ToListAsync(cancellationToken);
        var wantedIds = tags.Select(t => t.TagId).ToHashSet();
        db.AssetTags.RemoveRange(current.Where(at => !wantedIds.Contains(at.TagId)));
        var existing = await db.AssetTags.Where(at => at.AssetId == entity.AssetId).Select(at => at.TagId).ToListAsync(cancellationToken);
        foreach (var tagId in wantedIds.Except(existing))
        {
            db.AssetTags.Add(new AssetTag { AssetId = entity.AssetId, TagId = tagId });
        }

        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid.ToString(), cancellationToken);
    }

    /// <summary>Marks or unmarks the asset as a favorite of the signed-in owner (FR-LIB-08). Idempotent.</summary>
    public async Task<AssetDto> SetFavoriteAsync(Guid uid, bool favorite, CancellationToken cancellationToken)
    {
        var userId = request.UserId ?? throw new ApiException(401, ErrorCodes.Unauthorized, "Sign in to keep favorites.");
        var entity = await FindAsync(uid, cancellationToken);
        var existing = await db.AssetFavorites.SingleOrDefaultAsync(f => f.AssetId == entity.AssetId && f.AppUserId == userId, cancellationToken);
        if (favorite && existing is null)
        {
            db.AssetFavorites.Add(new AssetFavorite { AssetId = entity.AssetId, AppUserId = userId });
        }

        if (!favorite && existing is not null)
        {
            db.AssetFavorites.Remove(existing);
        }

        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid.ToString(), cancellationToken);
    }

    /// <summary>
    /// Counts one detail-page visit (D-12). A direct update: no audit row and no <c>UpdatedAt</c> change, so a
    /// view never shows up as a modification. Anonymous callers can only count active Public assets.
    /// </summary>
    public async Task<int> RecordViewAsync(Guid uid, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var updated = await Visible().Where(a => a.Uid == uid && a.IsActive)
            .ExecuteUpdateAsync(set => set.SetProperty(a => a.ViewCount, a => a.ViewCount + 1).SetProperty(a => a.LastViewedAt, now), cancellationToken);
        if (updated == 0)
        {
            throw ApiException.NotFound("Asset");
        }

        return await db.Assets.AsNoTracking().Where(a => a.Uid == uid).Select(a => a.ViewCount).SingleAsync(cancellationToken);
    }

    /// <summary>Everything for the owner; only active Public assets for anonymous callers.</summary>
    private IQueryable<Asset> Visible() =>
        request.IsSignedIn()
            ? db.Assets.AsNoTracking()
            : db.Assets.AsNoTracking().Where(a => a.IsActive && a.Visibility == AssetVisibility.Public);

    private IQueryable<AssetDto> Project(IQueryable<Asset> rows) => Project(rows, request.UserId);

    /// <summary>Asset rows as DTOs; <paramref name="userId"/> decides <c>isFavorite</c> (false for anonymous callers).</summary>
    internal static IQueryable<AssetDto> Project(IQueryable<Asset> rows, int? userId) =>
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
            a.IsActive,
            a.AssetTags.Where(t => t.Tag!.IsActive).OrderBy(t => t.Tag!.Name)
                .Select(t => new TagRef(t.Tag!.Slug, t.Tag.Name)).ToList(),
            a.CurrentVersion == null ? null : a.CurrentVersion.Version,
            a.ViewCount,
            userId != null && a.Favorites.Any(f => f.AppUserId == userId),
            a.License == null
                ? null
                : new AssetLicenseDto(a.License.Code, a.License.SpdxId, a.License.Name, a.License.Summary, a.License.Requirements, a.License.FullTextUrl),
            a.CopyrightHolder,
            a.CopyrightYear));

    /// <summary>A new, unsaved asset with <paramref name="input"/> applied and checked (type, category, technology, slug).</summary>
    public async Task<Asset> PrepareNewAsync(AssetInput input, CancellationToken cancellationToken)
    {
        var entity = new Asset();
        await ApplyAsync(entity, input, cancellationToken);
        return entity;
    }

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
        await ApplyLicenseAsync(entity, input, cancellationToken);
    }

    /// <summary>
    /// The licence and copyright notice (legal programme Phase 3). A Public asset must carry an explicitly chosen
    /// licence (all rights reserved counts) and a complete notice; nothing is ever assigned automatically.
    /// </summary>
    private async Task ApplyLicenseAsync(Asset entity, AssetInput input, CancellationToken cancellationToken)
    {
        int? licenseId = null;
        if (!string.IsNullOrWhiteSpace(input.LicenseCode))
        {
            // The asset's current licence stays usable after it is deactivated, so the asset can still be edited.
            licenseId = (await db.Licenses.SingleOrDefaultAsync(l => l.Code == input.LicenseCode && (l.IsActive || l.LicenseId == entity.LicenseId), cancellationToken)
                ?? throw ApiException.Validation("LicenseCode: no active licence has the code '" + input.LicenseCode + "'.")).LicenseId;
        }

        var holder = string.IsNullOrWhiteSpace(input.CopyrightHolder) ? null : input.CopyrightHolder.Trim();
        if (holder is not null && holder.Any(IsHiddenCharacter))
        {
            // The holder is written into LICENSE files: no line breaks, control or bidirectional-text characters.
            throw ApiException.Validation("CopyrightHolder: use one line of plain text (no line breaks or control characters).");
        }

        if (input.CopyrightYear > LatestCopyrightYear(clock.GetUtcNow()))
        {
            throw ApiException.Validation("CopyrightYear: the year can't be in the future.");
        }

        if (input.Visibility == AssetVisibility.Public && (licenseId is null || holder is null || input.CopyrightYear is null))
        {
            throw ApiException.Validation("LicenseCode: a Public asset needs a licence (or All rights reserved), a copyright holder and a copyright year.");
        }

        entity.LicenseId = licenseId;
        entity.CopyrightHolder = holder;
        entity.CopyrightYear = input.CopyrightYear;
    }

    /// <summary>
    /// The latest year a notice may carry: the year somewhere on Earth has reached (UTC+14), so an owner in any time
    /// zone can use their own new year from its first minute.
    /// </summary>
    internal static int LatestCopyrightYear(DateTimeOffset utcNow) => utcNow.ToOffset(TimeSpan.FromHours(14)).Year;

    internal static bool IsHiddenCharacter(char c) =>
        char.IsControl(c) || CharUnicodeInfo.GetUnicodeCategory(c) is UnicodeCategory.Format or UnicodeCategory.LineSeparator or UnicodeCategory.ParagraphSeparator;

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
