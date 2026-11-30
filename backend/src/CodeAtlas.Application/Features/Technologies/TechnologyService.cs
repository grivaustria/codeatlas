using System.ComponentModel.DataAnnotations;
using System.Linq.Expressions;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Domain.Classification;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Technologies;

public sealed record TechnologyDto(Guid Uid, string Code, string Name, string Language, int SortOrder, bool IsActive);

public sealed record TechnologyInput(
    [Required, RegularExpression("^[a-z0-9]+(-[a-z0-9]+)*$", ErrorMessage = "Use lower-case letters, digits and dashes."), MaxLength(32)] string Code,
    [Required, MaxLength(64)] string Name,
    [Required, RegularExpression("^[a-z0-9-]+$", ErrorMessage = "Use an editor language id, e.g. typescript."), MaxLength(32)] string Language,
    [Range(0, 9999)] int SortOrder);

/// <summary>Technologies are configurable reference data; readable anonymously, written by the owner.</summary>
public sealed class TechnologyService(IAppDbContext db, IRequestContext request)
{
    private static readonly SortMap<Technology> Sorts = new SortMap<Technology>("sortOrder,name", t => t.TechnologyId)
        .Add("sortOrder", t => t.SortOrder)
        .Add("name", t => t.Name)
        .Add("code", t => t.Code);

    private static readonly Expression<Func<Technology, TechnologyDto>> ToDto =
        t => new TechnologyDto(t.Uid, t.Code, t.Name, t.Language, t.SortOrder, t.IsActive);

    private static readonly Func<Technology, TechnologyDto> Map = ToDto.Compile();

    public async Task<ListResult<TechnologyDto>> ListAsync(PagedQuery query, CancellationToken cancellationToken)
    {
        var sort = Sorts.Parse(query.Sort);
        var active = request.IsSignedIn() ? query.IsActive ?? true : true;
        var rows = db.Technologies.AsNoTracking().Where(t => t.IsActive == active);
        if (query.SearchLower.Length > 0)
        {
            rows = rows.Where(t => t.Name.ToLower().Contains(query.SearchLower) || t.Code.Contains(query.SearchLower));
        }

        var page = await rows.ApplySort(sort).Select(ToDto).ToPagedAsync(query.EffectivePage, query.EffectivePageSize, cancellationToken);
        return new ListResult<TechnologyDto>(page, sort.Normalized, Filters.Of(("search", query.Search), ("isActive", active)));
    }

    public async Task<TechnologyDto> GetAsync(Guid uid, CancellationToken cancellationToken) =>
        Map(await FindAsync(uid, request.IsSignedIn(), cancellationToken));

    public async Task<TechnologyDto> CreateAsync(TechnologyInput input, CancellationToken cancellationToken)
    {
        await EnsureCodeFreeAsync(input.Code, null, cancellationToken);
        var entity = new Technology();
        Apply(entity, input);
        db.Technologies.Add(entity);
        await db.SaveChangesAsync(cancellationToken);
        return Map(entity);
    }

    public async Task<TechnologyDto> UpdateAsync(Guid uid, TechnologyInput input, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, true, cancellationToken);
        await EnsureCodeFreeAsync(input.Code, entity.TechnologyId, cancellationToken);
        Apply(entity, input);
        await db.SaveChangesAsync(cancellationToken);
        return Map(entity);
    }

    public async Task<TechnologyDto> SetActiveAsync(Guid uid, bool active, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, true, cancellationToken);
        if (!active && await db.Assets.AnyAsync(a => a.TechnologyId == entity.TechnologyId && a.IsActive, cancellationToken))
        {
            throw ApiException.Conflict("Active assets use this technology. Archive or change them first.", ErrorCodes.InUse);
        }

        if (active)
        {
            await EnsureCodeFreeAsync(entity.Code, entity.TechnologyId, cancellationToken);
        }

        entity.IsActive = active;
        await db.SaveChangesAsync(cancellationToken);
        return Map(entity);
    }

    private static void Apply(Technology entity, TechnologyInput input)
    {
        entity.Code = input.Code;
        entity.Name = input.Name.Trim();
        entity.Language = input.Language;
        entity.SortOrder = input.SortOrder;
    }

    private async Task<Technology> FindAsync(Guid uid, bool includeArchived, CancellationToken cancellationToken) =>
        await db.Technologies.SingleOrDefaultAsync(t => t.Uid == uid && (includeArchived || t.IsActive), cancellationToken)
        ?? throw ApiException.NotFound("Technology");

    private async Task EnsureCodeFreeAsync(string code, int? exceptId, CancellationToken cancellationToken)
    {
        if (await db.Technologies.AnyAsync(t => t.Code == code && t.IsActive && t.TechnologyId != exceptId, cancellationToken))
        {
            throw ApiException.Conflict("An active technology already uses the code '" + code + "'.");
        }
    }
}

/// <summary>Seeds the built-in technologies (by code; existing rows are left alone).</summary>
public sealed class TechnologySeeder(IAppDbContext db) : IDataSeeder
{
    public int Order => 20;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        Technology[] defaults =
        [
            new() { Code = "react", Name = "React", Language = "typescript", SortOrder = 10 },
            new() { Code = "typescript", Name = "TypeScript", Language = "typescript", SortOrder = 20 },
            new() { Code = "javascript", Name = "JavaScript", Language = "javascript", SortOrder = 30 },
            new() { Code = "csharp", Name = "C#", Language = "csharp", SortOrder = 40 },
            new() { Code = "sql", Name = "SQL", Language = "sql", SortOrder = 50 },
            new() { Code = "css", Name = "CSS", Language = "css", SortOrder = 60 },
        ];
        var existing = await db.Technologies.Select(t => t.Code).ToListAsync(cancellationToken);
        db.Technologies.AddRange(defaults.Where(d => !existing.Contains(d.Code)));
        await db.SaveChangesAsync(cancellationToken);
    }
}
