using System.ComponentModel.DataAnnotations;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Common.Text;
using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Categories;

public sealed record CategoryDto(
    Guid Uid, string Name, string Slug, string? Description, Guid? ParentUid, string? ParentName, int SortOrder, int AssetCount, bool IsActive);

public sealed record CategoryInput(
    [Required, MaxLength(80)] string Name,
    [MaxLength(500)] string? Description,
    Guid? ParentUid,
    [Range(0, 9999)] int SortOrder);

public sealed class CategoryQuery : PagedQuery
{
    /// <summary><c>root</c> for top-level categories, or a parent's uid.</summary>
    public string? Parent { get; set; }
}

/// <summary>Configurable, nestable categories. Readable anonymously; written by the owner.</summary>
public sealed class CategoryService(IAppDbContext db, IRequestContext request)
{
    private static readonly SortMap<Category> Sorts = new SortMap<Category>("sortOrder,name", c => c.CategoryId)
        .Add("sortOrder", c => c.SortOrder)
        .Add("name", c => c.Name)
        .Add("createdAt", c => c.CreatedAt);

    public async Task<ListResult<CategoryDto>> ListAsync(CategoryQuery query, CancellationToken cancellationToken)
    {
        var sort = Sorts.Parse(query.Sort);
        var active = request.IsSignedIn() ? query.IsActive ?? true : true;
        var rows = await VisibleAsync(db.Categories.AsNoTracking().Where(c => c.IsActive == active), cancellationToken);
        if (query.SearchLower.Length > 0)
        {
            rows = rows.Where(c => c.Name.ToLower().Contains(query.SearchLower));
        }

        if (string.Equals(query.Parent, "root", StringComparison.OrdinalIgnoreCase))
        {
            rows = rows.Where(c => c.ParentCategoryId == null);
        }
        else if (Guid.TryParse(query.Parent, out var parentUid))
        {
            rows = rows.Where(c => c.Parent != null && c.Parent.Uid == parentUid);
        }

        var page = await Project(rows.ApplySort(sort)).ToPagedAsync(query.EffectivePage, query.EffectivePageSize, cancellationToken);
        return new ListResult<CategoryDto>(page, sort.Normalized, Filters.Of(("search", query.Search), ("parent", query.Parent), ("isActive", active)));
    }

    public async Task<CategoryDto> GetAsync(Guid uid, CancellationToken cancellationToken)
    {
        var includeArchived = request.IsSignedIn();
        var rows = await VisibleAsync(db.Categories.AsNoTracking().Where(c => c.Uid == uid && (includeArchived || c.IsActive)), cancellationToken);
        return await Project(rows).SingleOrDefaultAsync(cancellationToken) ?? throw ApiException.NotFound("Category");
    }

    /// <summary>
    /// Visitors see a category only when it or one of its sub-categories holds a Public asset (as for tags, D-16), so
    /// categories used only by Private work stay invisible. The owner sees every category.
    /// </summary>
    private async Task<IQueryable<Category>> VisibleAsync(IQueryable<Category> rows, CancellationToken cancellationToken)
    {
        if (request.IsSignedIn())
        {
            return rows;
        }

        var parents = await db.Categories.AsNoTracking().ToDictionaryAsync(c => c.CategoryId, c => c.ParentCategoryId, cancellationToken);
        var used = await db.Assets.AsNoTracking()
            .Where(a => a.IsActive && a.Visibility == AssetVisibility.Public && a.CategoryId != null)
            .Select(a => a.CategoryId!.Value).Distinct().ToListAsync(cancellationToken);
        var visible = new HashSet<int>();
        foreach (var categoryId in used)
        {
            // Stops at an ancestor already marked: its own ancestors are marked too.
            int? current = categoryId;
            while (current is { } id && visible.Add(id))
            {
                current = parents.GetValueOrDefault(id);
            }
        }

        var ids = visible.ToList();
        return rows.Where(c => ids.Contains(c.CategoryId));
    }

    public async Task<CategoryDto> CreateAsync(CategoryInput input, CancellationToken cancellationToken)
    {
        var entity = new Category();
        await ApplyAsync(entity, input, cancellationToken);
        db.Categories.Add(entity);
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid, cancellationToken);
    }

    public async Task<CategoryDto> UpdateAsync(Guid uid, CategoryInput input, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, cancellationToken);
        await ApplyAsync(entity, input, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid, cancellationToken);
    }

    public async Task<CategoryDto> SetActiveAsync(Guid uid, bool active, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, cancellationToken);
        if (!active)
        {
            var inUse = await db.Categories.AnyAsync(c => c.ParentCategoryId == entity.CategoryId && c.IsActive, cancellationToken)
                || await db.Assets.AnyAsync(a => a.CategoryId == entity.CategoryId && a.IsActive, cancellationToken);
            if (inUse)
            {
                throw ApiException.Conflict("This category still has active sub-categories or assets. Move or archive them first.", ErrorCodes.InUse);
            }
        }
        else
        {
            entity.Slug = await UniqueSlugAsync(entity.Slug, entity.CategoryId, cancellationToken);
        }

        entity.IsActive = active;
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(entity.Uid, cancellationToken);
    }

    /// <summary>Visitors count Public assets only, as for tags (D-16): Private work stays invisible, counts included.</summary>
    private IQueryable<CategoryDto> Project(IQueryable<Category> rows)
    {
        var owner = request.IsSignedIn();
        return rows.Select(c => new CategoryDto(
            c.Uid,
            c.Name,
            c.Slug,
            c.Description,
            c.Parent == null ? null : c.Parent.Uid,
            c.Parent == null ? null : c.Parent.Name,
            c.SortOrder,
            db.Assets.Count(a => a.CategoryId == c.CategoryId && a.IsActive && (owner || a.Visibility == AssetVisibility.Public)),
            c.IsActive));
    }

    private async Task ApplyAsync(Category entity, CategoryInput input, CancellationToken cancellationToken)
    {
        int? parentId = null;
        if (input.ParentUid is { } parentUid)
        {
            var parent = await db.Categories.SingleOrDefaultAsync(c => c.Uid == parentUid && c.IsActive, cancellationToken)
                ?? throw ApiException.Validation("ParentUid: the parent category does not exist or is archived.");
            if (entity.CategoryId != 0 && await IsSelfOrDescendantAsync(parent.CategoryId, entity.CategoryId, cancellationToken))
            {
                throw ApiException.Validation("ParentUid: a category cannot be placed under itself or one of its sub-categories.");
            }

            parentId = parent.CategoryId;
        }

        var name = input.Name.Trim();
        if (entity.CategoryId == 0 || !string.Equals(entity.Name, name, StringComparison.Ordinal))
        {
            entity.Slug = await UniqueSlugAsync(SlugGenerator.Slugify(name), entity.CategoryId, cancellationToken);
        }

        entity.Name = name;
        entity.Description = string.IsNullOrWhiteSpace(input.Description) ? null : input.Description.Trim();
        entity.ParentCategoryId = parentId;
        entity.SortOrder = input.SortOrder;
    }

    /// <summary>Walks up from <paramref name="candidateId"/>; true when it reaches <paramref name="categoryId"/>.</summary>
    private async Task<bool> IsSelfOrDescendantAsync(int candidateId, int categoryId, CancellationToken cancellationToken)
    {
        var parents = await db.Categories.AsNoTracking().ToDictionaryAsync(c => c.CategoryId, c => c.ParentCategoryId, cancellationToken);
        var seen = new HashSet<int>();
        int? current = candidateId;
        while (current is { } id && seen.Add(id))
        {
            if (id == categoryId)
            {
                return true;
            }

            current = parents.GetValueOrDefault(id);
        }

        return false;
    }

    private async Task<string> UniqueSlugAsync(string slug, int exceptId, CancellationToken cancellationToken)
    {
        var taken = await db.Categories
            .Where(c => c.IsActive && c.CategoryId != exceptId && (c.Slug == slug || c.Slug.StartsWith(slug + "-")))
            .Select(c => c.Slug).ToListAsync(cancellationToken);
        return SlugGenerator.MakeUnique(slug, taken);
    }

    private async Task<Category> FindAsync(Guid uid, CancellationToken cancellationToken) =>
        await db.Categories.SingleOrDefaultAsync(c => c.Uid == uid, cancellationToken) ?? throw ApiException.NotFound("Category");
}
