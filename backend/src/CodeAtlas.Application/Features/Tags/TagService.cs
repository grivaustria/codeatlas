using System.ComponentModel.DataAnnotations;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Common.Text;
using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Tags;

public sealed record TagDto(Guid Uid, string Name, string Slug, int AssetCount, bool IsActive);

public sealed record TagInput([Required, MaxLength(50)] string Name);

/// <summary>
/// Free-form labels (FR-TAG-01). The owner sees every tag; anonymous callers only see active tags that
/// at least one active Public asset carries, with counts of those assets (D-16).
/// </summary>
public sealed class TagService(IAppDbContext db, IRequestContext request)
{
    /// <summary>Room for a <c>-NN</c> suffix inside the 50-character column.</summary>
    private const int SlugLength = 46;

    private static readonly SortMap<Tag> Sorts = new SortMap<Tag>("name", t => t.TagId)
        .Add("name", t => t.Name)
        .Add("createdAt", t => t.CreatedAt);

    public async Task<ListResult<TagDto>> ListAsync(PagedQuery query, CancellationToken cancellationToken)
    {
        var sort = Sorts.Parse(query.Sort);
        var owner = request.IsSignedIn();
        var active = owner ? query.IsActive ?? true : true;
        var rows = Visible().Where(t => t.IsActive == active);
        if (query.SearchLower.Length > 0)
        {
            rows = rows.Where(t => t.Name.ToLower().Contains(query.SearchLower));
        }

        var page = await Project(rows.ApplySort(sort)).ToPagedAsync(query.EffectivePage, query.EffectivePageSize, cancellationToken);
        return new ListResult<TagDto>(page, sort.Normalized, Filters.Of(("search", query.Search), ("isActive", active)));
    }

    public async Task<TagDto> GetAsync(Guid uid, CancellationToken cancellationToken) =>
        await Project(Visible().Where(t => t.Uid == uid)).SingleOrDefaultAsync(cancellationToken) ?? throw ApiException.NotFound("Tag");

    public async Task<TagDto> CreateAsync(TagInput input, CancellationToken cancellationToken)
    {
        var entity = new Tag();
        await ApplyAsync(entity, input, cancellationToken);
        db.Tags.Add(entity);
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid, cancellationToken);
    }

    public async Task<TagDto> UpdateAsync(Guid uid, TagInput input, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, cancellationToken);
        await ApplyAsync(entity, input, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid, cancellationToken);
    }

    /// <summary>Archiving keeps the assignments: an archived tag is hidden and cannot be assigned until restored.</summary>
    public async Task<TagDto> SetActiveAsync(Guid uid, bool active, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, cancellationToken);
        if (active)
        {
            entity.Slug = await UniqueSlugAsync(entity.Slug, entity.TagId, cancellationToken);
        }

        entity.IsActive = active;
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid, cancellationToken);
    }

    private IQueryable<Tag> Visible() =>
        request.IsSignedIn()
            ? db.Tags.AsNoTracking()
            : db.Tags.AsNoTracking().Where(t => t.IsActive && db.AssetTags.Any(at =>
                at.TagId == t.TagId && at.Asset!.IsActive && at.Asset.Visibility == AssetVisibility.Public));

    private IQueryable<TagDto> Project(IQueryable<Tag> rows)
    {
        var owner = request.IsSignedIn();
        return rows.Select(t => new TagDto(
            t.Uid,
            t.Name,
            t.Slug,
            db.AssetTags.Count(at => at.TagId == t.TagId && at.Asset!.IsActive && (owner || at.Asset.Visibility == AssetVisibility.Public)),
            t.IsActive));
    }

    private async Task ApplyAsync(Tag entity, TagInput input, CancellationToken cancellationToken)
    {
        var name = input.Name.Trim();
        if (name.Length == 0)
        {
            throw ApiException.Validation("Name: enter a tag name.");
        }

        if (entity.TagId == 0 || !string.Equals(entity.Name, name, StringComparison.Ordinal))
        {
            var slug = SlugGenerator.Slugify(name);
            slug = slug.Length > SlugLength ? slug[..SlugLength].TrimEnd('-') : slug;
            entity.Slug = await UniqueSlugAsync(slug, entity.TagId, cancellationToken);
        }

        entity.Name = name;
    }

    private async Task<string> UniqueSlugAsync(string slug, int exceptId, CancellationToken cancellationToken)
    {
        var taken = await db.Tags
            .Where(t => t.IsActive && t.TagId != exceptId && (t.Slug == slug || t.Slug.StartsWith(slug + "-")))
            .Select(t => t.Slug).ToListAsync(cancellationToken);
        return SlugGenerator.MakeUnique(slug, taken);
    }

    private async Task<Tag> FindAsync(Guid uid, CancellationToken cancellationToken) =>
        await db.Tags.SingleOrDefaultAsync(t => t.Uid == uid, cancellationToken) ?? throw ApiException.NotFound("Tag");
}
