using System.ComponentModel.DataAnnotations;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Common.Text;
using CodeAtlas.Domain.Preview;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Preview;

public sealed record PreviewDependencyDto(Guid Uid, string Template, string PackageName, string VersionRange, bool IsActive);

public sealed record PreviewDependencyInput(
    [Required, MaxLength(16)] string Template,
    [Required, MaxLength(214)] string PackageName,
    [Required, MaxLength(64)] string VersionRange);

/// <summary>
/// The per-template npm allow-list for previews (D-28). Visitors read the active entries (public previews
/// need them); only the owner edits. Entries are data: nothing is installed or fetched by the API.
/// </summary>
public sealed class PreviewDependencyService(IAppDbContext db, IRequestContext request)
{
    public async Task<IReadOnlyList<PreviewDependencyDto>> ListAsync(string? template, CancellationToken cancellationToken)
    {
        var rows = db.PreviewDependencies.AsNoTracking();
        if (!request.IsSignedIn())
        {
            rows = rows.Where(d => d.IsActive);
        }

        if (!string.IsNullOrWhiteSpace(template))
        {
            rows = rows.Where(d => d.Template == template);
        }

        return await rows.OrderBy(d => d.Template).ThenBy(d => d.PackageName)
            .Select(d => new PreviewDependencyDto(d.Uid, d.Template, d.PackageName, d.VersionRange, d.IsActive))
            .ToListAsync(cancellationToken);
    }

    public async Task<PreviewDependencyDto> CreateAsync(PreviewDependencyInput input, CancellationToken cancellationToken)
    {
        var entity = new PreviewDependency();
        Apply(entity, input);
        db.PreviewDependencies.Add(entity);
        await SaveAsync(entity, cancellationToken);
        return ToDto(entity);
    }

    public async Task<PreviewDependencyDto> UpdateAsync(Guid uid, PreviewDependencyInput input, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, cancellationToken);
        Apply(entity, input);
        await SaveAsync(entity, cancellationToken);
        return ToDto(entity);
    }

    public async Task<PreviewDependencyDto> SetActiveAsync(Guid uid, bool active, CancellationToken cancellationToken)
    {
        var entity = await FindAsync(uid, cancellationToken);
        entity.IsActive = active;
        await SaveAsync(entity, cancellationToken);
        return ToDto(entity);
    }

    private static void Apply(PreviewDependency entity, PreviewDependencyInput input)
    {
        var errors = new List<string>();
        var template = (input.Template ?? string.Empty).Trim().ToLowerInvariant();
        var name = (input.PackageName ?? string.Empty).Trim();
        var range = (input.VersionRange ?? string.Empty).Trim();
        if (!PreviewTemplate.WithPackages.Contains(template))
        {
            errors.Add("Template: use " + string.Join(" or ", PreviewTemplate.WithPackages) + ".");
        }

        if (!PackageRules.IsNpmName(name))
        {
            errors.Add("PackageName: enter a valid npm package name (lower case, optional @scope/).");
        }

        if (!PackageRules.IsVersionRange(range))
        {
            errors.Add("VersionRange: use a version range such as ^1.2.0 (at most 64 characters).");
        }

        if (errors.Count > 0)
        {
            throw ApiException.Validation(string.Join(" | ", errors));
        }

        (entity.Template, entity.PackageName, entity.VersionRange) = (template, name, range);
    }

    private async Task SaveAsync(PreviewDependency entity, CancellationToken cancellationToken)
    {
        var duplicate = entity.IsActive && await db.PreviewDependencies.AnyAsync(
            d => d.IsActive && d.Template == entity.Template && d.PackageName == entity.PackageName && d.PreviewDependencyId != entity.PreviewDependencyId,
            cancellationToken);
        if (duplicate)
        {
            throw ApiException.Conflict("'" + entity.PackageName + "' is already on the " + entity.Template + " list.");
        }

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            throw ApiException.Conflict("'" + entity.PackageName + "' was just added to the " + entity.Template + " list.");
        }
    }

    private async Task<PreviewDependency> FindAsync(Guid uid, CancellationToken cancellationToken) =>
        await db.PreviewDependencies.SingleOrDefaultAsync(d => d.Uid == uid, cancellationToken) ?? throw ApiException.NotFound("Preview package");

    private static PreviewDependencyDto ToDto(PreviewDependency d) => new(d.Uid, d.Template, d.PackageName, d.VersionRange, d.IsActive);
}

/// <summary>Default allow-list (owner decision 2026-12-01); adds only missing entries, never re-adds archived ones.</summary>
public sealed class PreviewDependencySeeder(IAppDbContext db) : IDataSeeder
{
    private static readonly (string Template, string Package, string Range)[] Defaults =
    [
        (PreviewTemplate.ReactTs, "react", "^19.0.0"),
        (PreviewTemplate.ReactTs, "react-dom", "^19.0.0"),
        (PreviewTemplate.ReactTs, "clsx", "^2.1.0"),
        (PreviewTemplate.ReactTs, "class-variance-authority", "^0.7.0"),
        (PreviewTemplate.ReactTs, "tailwind-merge", "^3.0.0"),
        (PreviewTemplate.ReactTs, "date-fns", "^4.0.0"),
        (PreviewTemplate.ReactTs, "zod", "^4.0.0"),
        (PreviewTemplate.ReactTs, "lucide-react", "^1.0.0"),
        (PreviewTemplate.ReactTs, "chart.js", "^4.0.0"),
        (PreviewTemplate.ReactTs, "react-chartjs-2", "^5.0.0"),
        (PreviewTemplate.ReactTs, "framer-motion", "^12.0.0"),
        (PreviewTemplate.ReactTs, "react-router-dom", "^7.0.0"),
        (PreviewTemplate.ReactTs, "@tailwindcss/browser", "^4.0.0"),
        (PreviewTemplate.VanillaTs, "date-fns", "^4.0.0"),
        (PreviewTemplate.VanillaTs, "zod", "^4.0.0"),
        (PreviewTemplate.VanillaTs, "clsx", "^2.1.0"),
    ];

    public int Order => 30;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        var existing = await db.PreviewDependencies.Select(d => d.Template + "|" + d.PackageName).ToListAsync(cancellationToken);
        db.PreviewDependencies.AddRange(Defaults
            .Where(d => !existing.Contains(d.Template + "|" + d.Package))
            .Select(d => new PreviewDependency { Template = d.Template, PackageName = d.Package, VersionRange = d.Range }));
        await db.SaveChangesAsync(cancellationToken);
    }
}
