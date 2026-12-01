using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Common.Text;
using CodeAtlas.Domain.Assets;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Versions;

/// <summary>
/// Immutable asset versions (FR-VER-01/02, D-05, D-13). Reads follow the asset's visibility: anonymous
/// callers only reach active Public assets, and never see dependencies on assets they cannot read (D-16).
/// There is no update or delete: a change is always a new version.
/// </summary>
public sealed class VersionService(IAppDbContext db, IRequestContext request)
{
    public const string Current = "current";

    public async Task<ListResult<VersionSummaryDto>> ListAsync(Guid assetUid, PagedQuery query, CancellationToken cancellationToken)
    {
        var asset = await VisibleAssetAsync(assetUid, cancellationToken);
        var rows = db.AssetVersions.AsNoTracking().Where(v => v.AssetId == asset.AssetId)
            .OrderByDescending(v => v.Major).ThenByDescending(v => v.Minor).ThenByDescending(v => v.Patch)
            .Select(v => new VersionSummaryDto(
                v.Version, v.ChangeDescription, v.CreatedAt, v.Files.Count, v.AssetVersionId == asset.CurrentVersionId,
                v.RestoredFromVersion == null ? null : v.RestoredFromVersion.Version));
        var page = await rows.ToPagedAsync(query.EffectivePage, query.EffectivePageSize, cancellationToken);
        return new ListResult<VersionSummaryDto>(page, "-version", Filters.Of());
    }

    /// <summary><paramref name="version"/> is a semantic version or <c>current</c>.</summary>
    public async Task<VersionDetailDto> GetAsync(Guid assetUid, string version, CancellationToken cancellationToken)
    {
        var asset = await VisibleAssetAsync(assetUid, cancellationToken);
        var rows = db.AssetVersions.AsNoTracking()
            .Include(v => v.Files).Include(v => v.Documentation).Include(v => v.Examples)
            .Include(v => v.Dependencies).ThenInclude(d => d.DependsOnAsset).Include(v => v.Properties)
            .Include(v => v.RestoredFromVersion)
            .Where(v => v.AssetId == asset.AssetId);
        rows = string.Equals(version, Current, StringComparison.OrdinalIgnoreCase)
            ? rows.Where(v => v.AssetVersionId == asset.CurrentVersionId)
            : rows.Where(v => v.Version == version);
        var entity = await rows.SingleOrDefaultAsync(cancellationToken) ?? throw ApiException.NotFound("Version");
        return ToDetail(entity, entity.AssetVersionId == asset.CurrentVersionId);
    }

    /// <summary>Saves a new version from a full snapshot and makes it current.</summary>
    public async Task<VersionDetailDto> CreateAsync(Guid assetUid, VersionInput input, CancellationToken cancellationToken)
    {
        var description = RequiredDescription(input.ChangeDescription);
        var snapshot = VersionSnapshot.From(input);
        var asset = await TrackedAssetAsync(assetUid, cancellationToken);
        var current = asset.CurrentVersion?.Version;
        if (!string.Equals(input.BaseVersion?.Trim() ?? string.Empty, current ?? string.Empty, StringComparison.Ordinal))
        {
            throw ApiException.Conflict("This asset was saved as version " + (current ?? "(none)") + " after you opened it. Reload and apply your changes again.");
        }

        var version = await AddNextVersionAsync(asset, input.Bump, description, snapshot, null, cancellationToken);
        await SaveNewVersionAsync(version, cancellationToken);
        return await GetAsync(assetUid, version.Version, cancellationToken);
    }

    /// <summary>Copies <paramref name="version"/>'s full snapshot into a new current version (D-41).</summary>
    public async Task<VersionDetailDto> RestoreAsync(Guid assetUid, string version, RestoreInput input, CancellationToken cancellationToken)
    {
        var description = RequiredDescription(input.ChangeDescription);
        var asset = await TrackedAssetAsync(assetUid, cancellationToken);
        var sourceId = await db.AssetVersions.Where(v => v.AssetId == asset.AssetId && v.Version == version)
            .Select(v => (int?)v.AssetVersionId).SingleOrDefaultAsync(cancellationToken) ?? throw ApiException.NotFound("Version");
        var source = await LoadAsync(sourceId, cancellationToken);
        var created = await AddNextVersionAsync(asset, input.Bump, description, VersionSnapshot.From(source), sourceId, cancellationToken);
        await SaveNewVersionAsync(created, cancellationToken);
        return await GetAsync(assetUid, created.Version, cancellationToken);
    }

    /// <summary>Compares two versions as text (D-42); same visibility as reading them.</summary>
    public async Task<IReadOnlyList<VersionDiffEntryDto>> CompareAsync(Guid assetUid, CompareQuery query, CancellationToken cancellationToken)
    {
        var asset = await VisibleAssetAsync(assetUid, cancellationToken);
        if (string.Equals(query.From, query.To, StringComparison.OrdinalIgnoreCase))
        {
            throw ApiException.Validation("To: choose a different version than From.");
        }

        var from = await LoadByNameAsync(asset, query.From, cancellationToken);
        var to = await LoadByNameAsync(asset, query.To, cancellationToken);
        if (from.AssetVersionId == to.AssetVersionId)
        {
            throw ApiException.Validation("To: choose a different version than From.");
        }

        return VersionDiff.Build(VersionSnapshot.From(from), VersionSnapshot.From(to));
    }

    /// <summary>The trimmed description; every owner-created version needs one (D-40).</summary>
    public static string RequiredDescription(string? value)
    {
        var description = (value ?? string.Empty).Trim();
        return description.Length is > 0 and <= 1000
            ? description
            : throw ApiException.Validation("ChangeDescription: describe what changed (at most 1000 characters).");
    }

    /// <summary>The asset with its current version, tracked for a new version.</summary>
    public async Task<Asset> TrackedAssetAsync(Guid assetUid, CancellationToken cancellationToken) =>
        await db.Assets.Include(a => a.CurrentVersion).SingleOrDefaultAsync(a => a.Uid == assetUid, cancellationToken)
            ?? throw ApiException.NotFound("Asset");

    /// <summary>
    /// Adds the next version of <paramref name="asset"/> (unsaved) and makes it current. Shared by saves, workspace
    /// versions and restore so the semver, dependency and "nothing changed" rules live in one place.
    /// </summary>
    public async Task<AssetVersion> AddNextVersionAsync(
        Asset asset, string bump, string description, VersionSnapshot snapshot, int? restoredFromId, CancellationToken cancellationToken)
    {
        var current = asset.CurrentVersion?.Version;
        var assetIds = await ResolveDependencyAssetsAsync(asset, snapshot, cancellationToken);
        if (asset.CurrentVersionId is { } currentId)
        {
            var stored = await LoadAsync(currentId, cancellationToken);
            if (VersionSnapshot.From(stored).Fingerprint() == snapshot.Fingerprint())
            {
                throw ApiException.Validation("Nothing changed since version " + current + ".");
            }
        }

        var next = current is null ? SemanticVersion.Initial : SemanticVersion.Parse(current).Bump(bump);
        var version = NewVersion(asset, next, description, snapshot, assetIds);
        version.RestoredFromVersionId = restoredFromId;
        db.AssetVersions.Add(version);
        asset.CurrentVersion = version;
        return version;
    }

    /// <summary>Saves pending changes that include a new version; a parallel save of the same number is a 409.</summary>
    public async Task SaveNewVersionAsync(AssetVersion version, CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            // Unique (AssetId, Version): another save won the race.
            throw ApiException.Conflict("Version " + version.Version + " was just created by another save. Reload and try again.");
        }
    }

    /// <summary>A new, unsaved version entity with its children. Used by saves, registration and the content seeder.</summary>
    public static AssetVersion NewVersion(
        Asset asset, SemanticVersion number, string? description, VersionSnapshot snapshot, IReadOnlyDictionary<Guid, int> assetIds) =>
        new()
        {
            Asset = asset,
            Version = number.ToString(),
            Major = number.Major,
            Minor = number.Minor,
            Patch = number.Patch,
            ChangeDescription = (description ?? string.Empty).Trim(),
            Files = snapshot.Files.Select(f => new AssetFile
            {
                Path = f.Path, Language = f.Language, Content = f.Content, SizeBytes = f.SizeBytes, Sha256 = f.Sha256,
            }).ToList(),
            Documentation = snapshot.Docs.Select(d => new AssetDocumentation { Section = d.Section, Markdown = d.Markdown }).ToList(),
            Examples = snapshot.Examples.Select((e, i) => new AssetExample
            {
                Title = e.Title, Description = e.Description, SampleCode = e.SampleCode, InputJson = e.InputJson,
                ExpectedOutputJson = e.ExpectedOutputJson, SortOrder = i,
            }).ToList(),
            Dependencies = snapshot.Dependencies.Select(d => new AssetDependency
            {
                Kind = d.Kind, PackageName = d.PackageName, VersionRange = d.VersionRange,
                DependsOnAssetId = d.AssetUid is { } uid ? assetIds[uid] : null,
            }).ToList(),
            Properties = snapshot.Properties.Select((p, i) => new AssetProperty
            {
                Name = p.Name, Label = p.Label, Kind = p.Kind, SchemaJson = p.SchemaJson, DefaultValueJson = p.DefaultValueJson,
                IsRequired = p.IsRequired, SortOrder = i,
            }).ToList(),
        };

    /// <summary>Uid → id of every asset the snapshot depends on; each must be active and not the asset itself.</summary>
    public async Task<IReadOnlyDictionary<Guid, int>> ResolveDependencyAssetsAsync(Asset asset, VersionSnapshot snapshot, CancellationToken cancellationToken)
    {
        var uids = snapshot.Dependencies.Where(d => d.AssetUid is not null).Select(d => d.AssetUid!.Value).Distinct().ToList();
        if (uids.Count == 0)
        {
            return new Dictionary<Guid, int>();
        }

        if (uids.Contains(asset.Uid))
        {
            throw ApiException.Validation("Dependencies: an asset cannot depend on itself.");
        }

        var found = await db.Assets.AsNoTracking().Where(a => uids.Contains(a.Uid) && a.IsActive)
            .ToDictionaryAsync(a => a.Uid, a => a.AssetId, cancellationToken);
        return found.Count == uids.Count
            ? found
            : throw ApiException.Validation("Dependencies: one or more assets do not exist or are archived.");
    }

    private async Task<AssetVersion> LoadByNameAsync(Asset asset, string version, CancellationToken cancellationToken)
    {
        var id = string.Equals(version, Current, StringComparison.OrdinalIgnoreCase)
            ? asset.CurrentVersionId
            : await db.AssetVersions.Where(v => v.AssetId == asset.AssetId && v.Version == version)
                .Select(v => (int?)v.AssetVersionId).SingleOrDefaultAsync(cancellationToken);
        return id is { } found ? await LoadAsync(found, cancellationToken) : throw ApiException.NotFound("Version " + version);
    }

    /// <summary>A version with every child loaded, untracked.</summary>
    public async Task<AssetVersion> LoadAsync(int versionId, CancellationToken cancellationToken) =>
        await db.AssetVersions.AsNoTracking()
            .Include(v => v.Files).Include(v => v.Documentation).Include(v => v.Examples)
            .Include(v => v.Dependencies).ThenInclude(d => d.DependsOnAsset).Include(v => v.Properties)
            .SingleAsync(v => v.AssetVersionId == versionId, cancellationToken);

    private async Task<Asset> VisibleAssetAsync(Guid uid, CancellationToken cancellationToken)
    {
        var owner = request.IsSignedIn();
        return await db.Assets.AsNoTracking()
            .Where(a => a.Uid == uid && (owner || (a.IsActive && a.Visibility == AssetVisibility.Public)))
            .SingleOrDefaultAsync(cancellationToken) ?? throw ApiException.NotFound("Asset");
    }

    private VersionDetailDto ToDetail(AssetVersion v, bool isCurrent)
    {
        var owner = request.IsSignedIn();
        return new VersionDetailDto(
            v.Version,
            v.ChangeDescription,
            v.CreatedAt,
            isCurrent,
            v.RestoredFromVersion?.Version,
            v.Files.OrderBy(f => f.Path, StringComparer.Ordinal)
                .Select(f => new VersionFileDto(f.Path, f.Language, f.Content, f.SizeBytes, f.Sha256)).ToList(),
            v.Documentation.OrderBy(d => VersionSnapshot.SectionOrder(d.Section)).Select(d => new VersionDocDto(d.Section, d.Markdown)).ToList(),
            v.Examples.OrderBy(e => e.SortOrder)
                .Select(e => new VersionExampleDto(e.Title, e.Description, e.SampleCode, e.InputJson, e.ExpectedOutputJson)).ToList(),
            v.Dependencies
                .Where(d => d.DependsOnAsset is null || owner || (d.DependsOnAsset.IsActive && d.DependsOnAsset.Visibility == AssetVisibility.Public))
                .OrderBy(d => d.Kind, StringComparer.Ordinal).ThenBy(d => d.PackageName ?? d.DependsOnAsset?.Name, StringComparer.Ordinal)
                .Select(d => new VersionDependencyDto(
                    d.Kind,
                    d.PackageName,
                    d.VersionRange,
                    d.DependsOnAsset is null ? null : new DependencyAssetDto(d.DependsOnAsset.Uid, d.DependsOnAsset.Slug, d.DependsOnAsset.Name)))
                .ToList(),
            v.Properties.OrderBy(p => p.SortOrder)
                .Select(p => new VersionPropertyDto(
                    p.Name, p.Label, p.Kind, PropertyRules.Element(p.SchemaJson), PropertyRules.Element(p.DefaultValueJson), p.IsRequired))
                .ToList());
    }
}
