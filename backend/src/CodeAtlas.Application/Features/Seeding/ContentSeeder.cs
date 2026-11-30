using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Common.Text;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Application.Features.Versions;
using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Seeding;

/// <summary>
/// Imports the seed library (FR-LIB-09, D-17) when <c>Seed:ContentPath</c> is set. Idempotent by slug: an asset
/// whose slug exists (active or archived) is skipped, so re-running never overwrites the owner's edits. Every
/// seeded asset is Private and gets version 1.0.0 built through the same snapshot rules as a save. Missing
/// categories and tags are created. Invalid seed content fails loudly, naming the asset.
/// </summary>
public sealed class ContentSeeder(IAppDbContext db, ISeedContentSource source, AssetService assets, VersionService versions) : IDataSeeder
{
    public int Order => 100;

    public async Task SeedAsync(CancellationToken cancellationToken) => await ImportAsync(cancellationToken);

    /// <summary>Returns the number of assets created.</summary>
    public async Task<int> ImportAsync(CancellationToken cancellationToken)
    {
        var seeds = await source.ReadAsync(cancellationToken);
        if (seeds.Count == 0)
        {
            return 0;
        }

        var taken = (await db.Assets.Select(a => a.Slug).ToListAsync(cancellationToken)).ToHashSet(StringComparer.Ordinal);

        // Assets without asset dependencies first, so dependencies on other seeds resolve.
        var created = 0;
        foreach (var seed in seeds.OrderBy(s => s.AssetDependencies.Count).ThenBy(s => s.Slug, StringComparer.Ordinal))
        {
            if (taken.Contains(seed.Slug))
            {
                continue;
            }

            await ImportOneAsync(seed, cancellationToken);
            taken.Add(seed.Slug);
            created++;
        }

        return created;
    }

    private async Task ImportOneAsync(SeedAsset seed, CancellationToken cancellationToken)
    {
        try
        {
            var asset = new Asset
            {
                Slug = SlugGenerator.Slugify(seed.Slug) == seed.Slug ? seed.Slug : throw ApiException.Validation("the folder name must be a slug."),
                Name = Required(seed.Name, 120, "name"),
                Summary = Required(seed.Summary, 500, "summary"),
                Visibility = AssetVisibility.Private,
                AssetTypeId = await db.AssetTypes.Where(t => t.Code == seed.Type && t.IsActive).Select(t => (int?)t.AssetTypeId)
                    .SingleOrDefaultAsync(cancellationToken) ?? throw ApiException.Validation("unknown type '" + seed.Type + "'."),
                TechnologyId = seed.Technology is null ? null
                    : await db.Technologies.Where(t => t.Code == seed.Technology && t.IsActive).Select(t => (int?)t.TechnologyId)
                        .SingleOrDefaultAsync(cancellationToken) ?? throw ApiException.Validation("unknown technology '" + seed.Technology + "'."),
                CategoryId = seed.Category is null ? null : (await CategoryAsync(seed.Category, cancellationToken)).CategoryId,
            };

            var dependencies = seed.PackageDependencies.ToList();
            foreach (var dependency in seed.AssetDependencies)
            {
                var uid = await db.Assets.Where(a => a.Slug == dependency.Slug && a.IsActive).Select(a => (Guid?)a.Uid).SingleOrDefaultAsync(cancellationToken)
                    ?? throw ApiException.Validation("depends on unknown asset '" + dependency.Slug + "'.");
                dependencies.Add(new VersionDependencyInput(DependencyKind.Asset, null, null, uid));
            }

            var snapshot = VersionSnapshot.From(new VersionInput("patch", null, null, seed.Files, seed.Docs, seed.Examples, dependencies));
            var dependencyIds = await versions.ResolveDependencyAssetsAsync(asset, snapshot, cancellationToken);
            foreach (var tag in seed.Tags.Distinct(StringComparer.OrdinalIgnoreCase))
            {
                asset.AssetTags.Add(new AssetTag { Tag = await TagAsync(tag, cancellationToken) });
            }

            await assets.RegisterAsync(asset, "Imported from the seed library (" + seed.Source + ")", snapshot, dependencyIds, cancellationToken);
        }
        catch (ApiException problem)
        {
            throw new InvalidOperationException("Seed asset '" + seed.Slug + "': " + problem.Message, problem);
        }
    }

    private static string Required(string value, int max, string field)
    {
        var trimmed = (value ?? string.Empty).Trim();
        return trimmed.Length is > 0 && trimmed.Length <= max ? trimmed : throw ApiException.Validation(field + " is required (at most " + max + " characters).");
    }

    private async Task<Category> CategoryAsync(string name, CancellationToken cancellationToken)
    {
        var slug = SlugGenerator.Slugify(name);
        var existing = await db.Categories.SingleOrDefaultAsync(c => c.Slug == slug && c.IsActive, cancellationToken);
        if (existing is not null)
        {
            return existing;
        }

        var category = new Category { Name = name.Trim(), Slug = slug, SortOrder = 100 };
        db.Categories.Add(category);
        await db.SaveChangesAsync(cancellationToken);
        return category;
    }

    private async Task<Tag> TagAsync(string name, CancellationToken cancellationToken)
    {
        var slug = SlugGenerator.Slugify(name);
        var existing = await db.Tags.SingleOrDefaultAsync(t => t.Slug == slug && t.IsActive, cancellationToken);
        if (existing is not null)
        {
            return existing;
        }

        var tag = new Tag { Name = name.Trim(), Slug = slug };
        db.Tags.Add(tag);
        await db.SaveChangesAsync(cancellationToken);
        return tag;
    }
}
