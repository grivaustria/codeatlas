using CodeAtlas.Application.Features.Versions;

namespace CodeAtlas.Application.Features.Seeding;

/// <summary><c>Seed:ContentPath</c>: the folder holding <c>assets/&lt;slug&gt;/</c>. Unset = no content seeding (D-17).</summary>
public sealed class SeedOptions
{
    public const string Section = "Seed";

    public string? ContentPath { get; set; }
}

/// <summary>A dependency on another seeded or existing asset, by slug.</summary>
public sealed record SeedAssetDependency(string Slug);

/// <summary>One asset read from <c>seed/assets/&lt;slug&gt;/</c>: <c>asset.json</c>, <c>files/**</c> and <c>docs/&lt;section&gt;.md</c>.</summary>
public sealed record SeedAsset(
    string Slug,
    string Name,
    string Summary,
    string Type,
    string? Technology,
    string? Category,
    IReadOnlyList<string> Tags,
    string Source,
    IReadOnlyList<VersionFileInput> Files,
    IReadOnlyList<VersionDocInput> Docs,
    IReadOnlyList<VersionExampleInput> Examples,
    IReadOnlyList<VersionDependencyInput> PackageDependencies,
    IReadOnlyList<SeedAssetDependency> AssetDependencies);

/// <summary>Reads seed assets from wherever they live (the file system in Infrastructure).</summary>
public interface ISeedContentSource
{
    /// <summary>Empty when content seeding is not configured.</summary>
    Task<IReadOnlyList<SeedAsset>> ReadAsync(CancellationToken cancellationToken);
}
