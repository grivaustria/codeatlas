using System.ComponentModel.DataAnnotations;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Domain.Classification;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.AssetTypes;

public sealed record AssetTypeDto(Guid Uid, string Code, string Name, string? Description, string? Icon, int SortOrder, bool IsActive);

public sealed record AssetTypeInput(
    [Required, RegularExpression("^[a-z0-9]+(-[a-z0-9]+)*$", ErrorMessage = "Use lower-case letters, digits and dashes."), MaxLength(32)] string Code,
    [Required, MaxLength(64)] string Name,
    [MaxLength(500)] string? Description,
    [MaxLength(64)] string? Icon,
    [Range(0, 9999)] int SortOrder);

/// <summary>Asset types are configurable reference data; readable anonymously, written by the owner.</summary>
public sealed class AssetTypeService(IAppDbContext db, IRequestContext request)
{
    private static readonly SortMap<AssetType> Sorts = new SortMap<AssetType>("sortOrder,name", t => t.AssetTypeId)
        .Add("sortOrder", t => t.SortOrder)
        .Add("name", t => t.Name)
        .Add("code", t => t.Code);

    public async Task<ListResult<AssetTypeDto>> ListAsync(PagedQuery query, CancellationToken cancellationToken)
    {
        var sort = Sorts.Parse(query.Sort);
        var active = request.IsSignedIn() ? query.IsActive ?? true : true;
        var rows = db.AssetTypes.AsNoTracking().Where(t => t.IsActive == active);
        if (query.SearchLower.Length > 0)
        {
            rows = rows.Where(t => t.Name.ToLower().Contains(query.SearchLower) || t.Code.Contains(query.SearchLower));
        }

        var page = await rows.ApplySort(sort).Select(ToDto).ToPagedAsync(query.EffectivePage, query.EffectivePageSize, cancellationToken);
        return new ListResult<AssetTypeDto>(page, sort.Normalized, Filters.Of(("search", query.Search), ("isActive", active)));
    }

    public async Task<AssetTypeDto> GetAsync(Guid uid, CancellationToken cancellationToken) =>
        Map(await FindAsync(uid, request.IsSignedIn(), cancellationToken));

    public async Task<AssetTypeDto> CreateAsync(AssetTypeInput input, CancellationToken cancellationToken)
    {
        await EnsureCodeFreeAsync(input.Code, null, cancellationToken);
        var entity = new AssetType();
        Apply(entity, input);
        db.AssetTypes.Add(entity);
        await db.SaveChangesAsync(cancellationToken);
        return Map(entity);
    }

    public async Task<AssetTypeDto> UpdateAsync(Guid uid, AssetTypeInput input, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, true, cancellationToken);
        await EnsureCodeFreeAsync(input.Code, entity.AssetTypeId, cancellationToken);
        Apply(entity, input);
        await db.SaveChangesAsync(cancellationToken);
        return Map(entity);
    }

    public async Task<AssetTypeDto> SetActiveAsync(Guid uid, bool active, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, true, cancellationToken);
        if (!active && await db.Assets.AnyAsync(a => a.AssetTypeId == entity.AssetTypeId && a.IsActive, cancellationToken))
        {
            throw ApiException.Conflict("Active assets use this type. Archive or move them first.", ErrorCodes.InUse);
        }

        if (active)
        {
            await EnsureCodeFreeAsync(entity.Code, entity.AssetTypeId, cancellationToken);
        }

        entity.IsActive = active;
        await db.SaveChangesAsync(cancellationToken);
        return Map(entity);
    }

    private static readonly System.Linq.Expressions.Expression<Func<AssetType, AssetTypeDto>> ToDto =
        t => new AssetTypeDto(t.Uid, t.Code, t.Name, t.Description, t.Icon, t.SortOrder, t.IsActive);

    private static readonly Func<AssetType, AssetTypeDto> Map = ToDto.Compile();

    private static void Apply(AssetType entity, AssetTypeInput input)
    {
        entity.Code = input.Code;
        entity.Name = input.Name.Trim();
        entity.Description = string.IsNullOrWhiteSpace(input.Description) ? null : input.Description.Trim();
        entity.Icon = string.IsNullOrWhiteSpace(input.Icon) ? null : input.Icon.Trim();
        entity.SortOrder = input.SortOrder;
    }

    private async Task<AssetType> FindAsync(Guid uid, bool includeArchived, CancellationToken cancellationToken) =>
        await db.AssetTypes.SingleOrDefaultAsync(t => t.Uid == uid && (includeArchived || t.IsActive), cancellationToken)
        ?? throw ApiException.NotFound("Asset type");

    private async Task EnsureCodeFreeAsync(string code, int? exceptId, CancellationToken cancellationToken)
    {
        if (await db.AssetTypes.AnyAsync(t => t.Code == code && t.IsActive && t.AssetTypeId != exceptId, cancellationToken))
        {
            throw ApiException.Conflict("An active asset type already uses the code '" + code + "'.");
        }
    }
}

/// <summary>Seeds the four built-in asset types (by code; existing rows are left alone).</summary>
public sealed class AssetTypeSeeder(IAppDbContext db) : IDataSeeder
{
    public int Order => 10;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        AssetType[] defaults =
        [
            new() { Code = "component", Name = "Component", Icon = "layout-template", SortOrder = 10, Description = "Reusable UI components." },
            new() { Code = "helper", Name = "Helper function", Icon = "function-square", SortOrder = 20, Description = "Utility and helper functions." },
            new() { Code = "hook", Name = "Custom hook", Icon = "anchor", SortOrder = 30, Description = "Reusable React hooks." },
            new() { Code = "snippet", Name = "Snippet", Icon = "code", SortOrder = 40, Description = "Patterns, configurations and code snippets." },
        ];
        var existing = await db.AssetTypes.Select(t => t.Code).ToListAsync(cancellationToken);
        db.AssetTypes.AddRange(defaults.Where(d => !existing.Contains(d.Code)));
        await db.SaveChangesAsync(cancellationToken);
    }
}
