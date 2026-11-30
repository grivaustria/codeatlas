using System.Text.Json;
using CodeAtlas.Application.Features.Seeding;
using CodeAtlas.Application.Features.Versions;
using Microsoft.Extensions.Options;

namespace CodeAtlas.Infrastructure.Seeding;

/// <summary>
/// Reads <c>&lt;ContentPath&gt;/assets/&lt;slug&gt;/</c>: <c>asset.json</c> (metadata, examples, dependencies),
/// <c>files/**</c> (the source, paths relative to <c>files/</c>) and <c>docs/&lt;section&gt;.md</c>. Files are
/// read as text only; nothing is executed.
/// </summary>
public sealed class SeedFolderReader(IOptions<SeedOptions> options) : ISeedContentSource
{
    private static readonly JsonSerializerOptions Json = new() { PropertyNameCaseInsensitive = true, ReadCommentHandling = JsonCommentHandling.Skip };

    public async Task<IReadOnlyList<SeedAsset>> ReadAsync(CancellationToken cancellationToken)
    {
        var root = options.Value.ContentPath;
        if (string.IsNullOrWhiteSpace(root))
        {
            return [];
        }

        var assetsFolder = Path.Combine(Path.GetFullPath(root), "assets");
        if (!Directory.Exists(assetsFolder))
        {
            throw new InvalidOperationException("Seed:ContentPath has no 'assets' folder: " + assetsFolder);
        }

        var seeds = new List<SeedAsset>();
        foreach (var folder in Directory.GetDirectories(assetsFolder).Order(StringComparer.Ordinal))
        {
            seeds.Add(await ReadAssetAsync(folder, cancellationToken));
        }

        return seeds;
    }

    private static async Task<SeedAsset> ReadAssetAsync(string folder, CancellationToken cancellationToken)
    {
        var slug = Path.GetFileName(folder);
        var manifestPath = Path.Combine(folder, "asset.json");
        if (!File.Exists(manifestPath))
        {
            throw new InvalidOperationException("Seed asset '" + slug + "' has no asset.json.");
        }

        SeedManifest manifest;
        await using (var stream = File.OpenRead(manifestPath))
        {
            manifest = await JsonSerializer.DeserializeAsync<SeedManifest>(stream, Json, cancellationToken)
                ?? throw new InvalidOperationException("Seed asset '" + slug + "': asset.json is empty.");
        }

        var filesFolder = Path.Combine(folder, "files");
        var files = new List<VersionFileInput>();
        if (Directory.Exists(filesFolder))
        {
            foreach (var path in Directory.GetFiles(filesFolder, "*", SearchOption.AllDirectories).Order(StringComparer.Ordinal))
            {
                var relative = Path.GetRelativePath(filesFolder, path).Replace('\\', '/');
                files.Add(new VersionFileInput(relative, null, Normalize(await File.ReadAllTextAsync(path, cancellationToken))));
            }
        }

        var docsFolder = Path.Combine(folder, "docs");
        var docs = new List<VersionDocInput>();
        if (Directory.Exists(docsFolder))
        {
            foreach (var path in Directory.GetFiles(docsFolder, "*.md").Order(StringComparer.Ordinal))
            {
                docs.Add(new VersionDocInput(Path.GetFileNameWithoutExtension(path), Normalize(await File.ReadAllTextAsync(path, cancellationToken))));
            }
        }

        var examples = (manifest.Examples ?? []).Select(e => new VersionExampleInput(
            e.Title ?? string.Empty, e.Description, e.SampleCode, RawJson(e.Input), RawJson(e.ExpectedOutput))).ToList();
        var packages = (manifest.Dependencies ?? []).Where(d => d.Asset is null)
            .Select(d => new VersionDependencyInput(d.Kind ?? string.Empty, d.PackageName, d.VersionRange, null)).ToList();
        var assetDependencies = (manifest.Dependencies ?? []).Where(d => d.Asset is not null).Select(d => new SeedAssetDependency(d.Asset!)).ToList();

        return new SeedAsset(
            slug,
            manifest.Name ?? string.Empty,
            manifest.Summary ?? string.Empty,
            manifest.Type ?? string.Empty,
            manifest.Technology,
            manifest.Category,
            manifest.Tags ?? [],
            manifest.Source ?? "unknown",
            files,
            docs,
            examples,
            packages,
            assetDependencies);
    }

    /// <summary>Line endings as LF so a Windows checkout and a Linux one produce the same hashes.</summary>
    private static string Normalize(string text) => text.Replace("\r\n", "\n", StringComparison.Ordinal);

    private static string? RawJson(JsonElement? value) =>
        value is { ValueKind: not JsonValueKind.Undefined and not JsonValueKind.Null } element ? element.GetRawText() : null;

    private sealed record SeedManifest(
        string? Name,
        string? Summary,
        string? Type,
        string? Technology,
        string? Category,
        IReadOnlyList<string>? Tags,
        string? Source,
        IReadOnlyList<SeedExample>? Examples,
        IReadOnlyList<SeedDependency>? Dependencies);

    private sealed record SeedExample(string? Title, string? Description, string? SampleCode, JsonElement? Input, JsonElement? ExpectedOutput);

    private sealed record SeedDependency(string? Kind, string? PackageName, string? VersionRange, string? Asset);
}
