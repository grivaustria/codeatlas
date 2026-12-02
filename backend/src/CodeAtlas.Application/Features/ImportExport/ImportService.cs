using System.ComponentModel.DataAnnotations;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Common.Text;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Application.Features.Versions;
using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.ImportExport;

/// <summary>
/// Stateless import (D-43): <see cref="PreviewAsync"/> reads the upload and reports what it would create without
/// writing; <see cref="ImportAsync"/> takes the same upload again with the owner's choices, re-validates it and
/// registers every chosen asset at 1.0.0 in one transaction, so either all of them are created or none.
/// </summary>
public sealed class ImportService(IAppDbContext db, AssetService assets, VersionService versions)
{
    public const string VersionDescription = "Imported";

    private sealed record Candidate(ImportCandidateDto Dto, ImportDraft Draft, VersionSnapshot? Snapshot);

    public async Task<ImportPreviewDto> PreviewAsync(IReadOnlyList<UploadedFile> uploads, CancellationToken cancellationToken)
    {
        var batch = ImportReader.Read(uploads);
        var candidates = await BuildAsync(batch, cancellationToken);
        return new ImportPreviewDto(candidates.Select(c => c.Dto).ToList(), batch.Warnings);
    }

    public async Task<ImportResultDto> ImportAsync(IReadOnlyList<UploadedFile> uploads, ImportConfirmInput input, CancellationToken cancellationToken)
    {
        Validate(input);
        var batch = ImportReader.Read(uploads);
        var candidates = await BuildAsync(batch, cancellationToken);
        var chosen = input.Items.Select(choice => (Choice: choice, Candidate: Match(candidates, choice))).ToList();

        var imported = new List<ImportedAssetDto>();
        await db.ExecuteInTransactionAsync(async ct =>
        {
            imported.Clear();
            foreach (var (choice, candidate) in chosen)
            {
                var asset = await assets.PrepareNewAsync(
                    new AssetInput(choice.Name, choice.Summary, choice.TypeCode, choice.CategoryUid, choice.TechnologyCode, choice.Visibility, choice.LicenseCode, choice.CopyrightHolder, choice.CopyrightYear), ct);
                foreach (var tag in candidate.Draft.Tags)
                {
                    asset.AssetTags.Add(new AssetTag { Tag = await TagAsync(tag, ct) });
                }

                var snapshot = candidate.Snapshot!;
                var dependencyIds = await versions.ResolveDependencyAssetsAsync(asset, snapshot, ct);
                await assets.RegisterAsync(asset, VersionDescription, snapshot, dependencyIds, ct);
                imported.Add(new ImportedAssetDto(asset.Uid, asset.Slug, asset.Name, SemanticVersion.Initial.ToString()));
            }
        }, cancellationToken);

        return new ImportResultDto(imported);
    }

    private static void Validate(ImportConfirmInput input)
    {
        var problems = new List<ValidationResult>();
        Validator.TryValidateObject(input, new ValidationContext(input), problems, validateAllProperties: true);
        foreach (var item in input.Items ?? [])
        {
            Validator.TryValidateObject(item, new ValidationContext(item), problems, validateAllProperties: true);
        }

        if (problems.Count > 0)
        {
            throw ApiException.Validation(string.Join(" | ", problems.Select(p => p.ErrorMessage).Distinct()));
        }

        var items = input.Items ?? [];
        if (items.Select(i => i.Index).Distinct().Count() != items.Count)
        {
            throw ApiException.Validation("Items: each candidate may be chosen once.");
        }
    }

    /// <summary>The previewed candidate a choice refers to; a different fingerprint means a different upload.</summary>
    private static Candidate Match(IReadOnlyList<Candidate> candidates, ImportChoice choice)
    {
        if (choice.Index >= candidates.Count)
        {
            throw ApiException.Conflict("The upload differs from the preview; preview it again.");
        }

        var candidate = candidates[choice.Index];
        if (candidate.Snapshot is null)
        {
            throw ApiException.Validation(candidate.Dto.Name + ": " + string.Join(" | ", candidate.Dto.Errors));
        }

        return candidate.Dto.Fingerprint == choice.Fingerprint
            ? candidate
            : throw ApiException.Conflict("The upload differs from the preview; preview it again.");
    }

    private async Task<List<Candidate>> BuildAsync(ImportBatch batch, CancellationToken cancellationToken)
    {
        var types = await db.AssetTypes.Where(t => t.IsActive).Select(t => t.Code).ToListAsync(cancellationToken);
        var technologies = await db.Technologies.Where(t => t.IsActive).Select(t => t.Code).ToListAsync(cancellationToken);
        var candidates = new List<Candidate>();
        for (var i = 0; i < batch.Drafts.Count; i++)
        {
            candidates.Add(await BuildOneAsync(i, batch.Drafts[i], types, technologies, cancellationToken));
        }

        return candidates;
    }

    private async Task<Candidate> BuildOneAsync(
        int index, ImportDraft draft, List<string> types, List<string> technologies, CancellationToken cancellationToken)
    {
        var warnings = draft.Warnings.ToList();
        var errors = new List<string>();

        var type = types.Contains(draft.TypeCode) ? draft.TypeCode : Fallback(draft.TypeCode, "type", ImportReader.DefaultType, warnings);
        var technology = draft.TechnologyCode is null || technologies.Contains(draft.TechnologyCode)
            ? draft.TechnologyCode
            : Fallback(draft.TechnologyCode, "technology", null, warnings);

        Category? category = null;
        if (draft.CategoryName is { } categoryName)
        {
            var categorySlug = SlugGenerator.Slugify(categoryName);
            category = await db.Categories.AsNoTracking().SingleOrDefaultAsync(c => c.Slug == categorySlug && c.IsActive, cancellationToken);
            if (category is null)
            {
                warnings.Add("Category '" + categoryName + "' does not exist here; pick one or leave it empty.");
            }
        }

        var dependencies = await DependenciesAsync(draft.Dependencies, warnings, cancellationToken);
        VersionSnapshot? snapshot = null;
        try
        {
            snapshot = VersionSnapshot.From(new VersionInput(
                "patch", null, null, draft.Files, draft.Docs, draft.Examples, dependencies, draft.Properties));
            if (snapshot.Files.Count == 0 && snapshot.Docs.Count == 0)
            {
                errors.Add("Nothing to import: no source files or documentation.");
                snapshot = null;
            }
        }
        catch (ApiException problem)
        {
            errors.AddRange(problem.Message.Split(" | "));
        }

        var slug = SlugGenerator.Slugify(draft.Name);
        var taken = await db.Assets.AnyAsync(a => a.Slug == slug, cancellationToken);
        if (taken)
        {
            warnings.Add("An asset with the slug '" + slug + "' exists; this one gets a numbered slug.");
        }

        var files = snapshot?.Files.Select(f => new ImportFileDto(f.Path, f.Language, f.SizeBytes)).ToList()
            ?? draft.Files.Select(f => new ImportFileDto(f.Path ?? string.Empty, f.Language ?? string.Empty, (f.Content ?? string.Empty).Length)).ToList();
        var dto = new ImportCandidateDto(
            index,
            snapshot?.Fingerprint() ?? string.Empty,
            draft.Name,
            draft.Summary,
            type ?? ImportReader.DefaultType,
            technology,
            category?.Uid,
            draft.CategoryName,
            draft.Visibility,
            draft.Tags,
            slug,
            taken,
            files,
            snapshot?.Docs.Select(d => d.Section).ToList() ?? [],
            draft.Examples.Count,
            snapshot?.Dependencies.Count ?? 0,
            draft.Properties.Count,
            warnings,
            errors);
        return new Candidate(dto, draft, snapshot);
    }

    private static string? Fallback(string given, string what, string? fallback, List<string> warnings)
    {
        warnings.Add("Unknown " + what + " '" + given + "'" + (fallback is null ? "; left empty." : "; '" + fallback + "' is suggested instead."));
        return fallback;
    }

    /// <summary>Package dependencies pass through; asset dependencies are matched by slug and dropped (with a warning) when absent.</summary>
    private async Task<List<VersionDependencyInput>> DependenciesAsync(
        IReadOnlyList<ManifestDependency> dependencies, List<string> warnings, CancellationToken cancellationToken)
    {
        var result = new List<VersionDependencyInput>();
        foreach (var dependency in dependencies)
        {
            if (dependency.Kind != DependencyKind.Asset)
            {
                result.Add(new VersionDependencyInput(dependency.Kind, dependency.PackageName, dependency.VersionRange, null));
                continue;
            }

            var slug = dependency.AssetSlug ?? string.Empty;
            var uid = await db.Assets.Where(a => a.Slug == slug && a.IsActive).Select(a => (Guid?)a.Uid).SingleOrDefaultAsync(cancellationToken);
            if (uid is null)
            {
                warnings.Add("Depends on asset '" + slug + "', which does not exist here; the dependency is left out.");
                continue;
            }

            result.Add(new VersionDependencyInput(DependencyKind.Asset, null, null, uid));
        }

        return result;
    }

    private async Task<Tag> TagAsync(string name, CancellationToken cancellationToken)
    {
        var slug = SlugGenerator.Slugify(name);
        var existing = await db.Tags.SingleOrDefaultAsync(t => t.Slug == slug, cancellationToken);
        if (existing is not null)
        {
            return existing;
        }

        var tag = new Tag { Name = name, Slug = slug };
        db.Tags.Add(tag);
        await db.SaveChangesAsync(cancellationToken);
        return tag;
    }
}
