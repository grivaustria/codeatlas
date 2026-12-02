using System.ComponentModel.DataAnnotations;
using System.IO.Compression;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Application.Features.Licenses;
using CodeAtlas.Application.Features.Versions;
using CodeAtlas.Application.Features.Workspaces;
using CodeAtlas.Domain.Assets;

namespace CodeAtlas.Application.Features.ImportExport;

/// <summary>A file to send back as a download; the name is generated server-side from slugs only.</summary>
public sealed record ExportFile(string FileName, string ContentType, byte[] Content);

public sealed record ExportCollectionInput([Required, MinLength(1), MaxLength(ExportService.MaxCollection)] IReadOnlyList<Guid> Uids);

/// <summary>
/// Exports (FR-IO-02, D-46) in the format import reads: <c>codeatlas.json</c> plus <c>files/</c> and
/// <c>docs/&lt;section&gt;.md</c>, one folder per asset in a collection. Reads go through the services that already
/// enforce visibility, so a visitor can export exactly what they can read and nothing more.
/// </summary>
public sealed class ExportService(AssetService assets, VersionService versions, WorkspaceService workspaces)
{
    public const int MaxCollection = 100;
    public const string PartAll = "all";
    public const string PartDocs = "docs";
    private const string Zip = "application/zip";

    private static readonly JsonSerializerOptions ManifestJson = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public async Task<ExportFile> VersionAsync(Guid uid, string version, string? part, CancellationToken cancellationToken)
    {
        var docsOnly = (part ?? PartAll) switch
        {
            PartAll => false,
            PartDocs => true,
            _ => throw ApiException.Validation("Part: use 'all' or 'docs'."),
        };

        var detail = await versions.GetAsync(uid, version, cancellationToken);
        var asset = await assets.GetAsync(uid.ToString(), cancellationToken);
        var bytes = Write(archive =>
        {
            if (docsOnly)
            {
                WriteDocs(archive, string.Empty, detail);
                Add(archive, LicenseTexts.FileName, LicenseTexts.LicenseFile(asset));
                return;
            }

            WriteAsset(archive, string.Empty, asset, detail);
        });
        return new ExportFile(asset.Slug + "-" + detail.Version + (docsOnly ? "-docs" : string.Empty) + ".zip", Zip, bytes);
    }

    /// <summary>The version as a source npm package (D-50); a 400 explains why an asset cannot be packaged.</summary>
    public async Task<ExportFile> NpmPackageAsync(Guid uid, string version, CancellationToken cancellationToken)
    {
        var detail = await versions.GetAsync(uid, version, cancellationToken);
        var asset = await assets.GetAsync(uid.ToString(), cancellationToken);
        return new ExportFile(NpmPackageBuilder.FileName(asset, detail), "application/gzip", NpmPackageBuilder.Build(asset, detail));
    }

    /// <summary>A workspace's saved files as a plain project ZIP (drafts as saved, D-24); owner only.</summary>
    public async Task<ExportFile> WorkspaceAsync(Guid uid, CancellationToken cancellationToken)
    {
        var workspace = await workspaces.GetAsync(uid, cancellationToken);
        var bytes = Write(archive =>
        {
            foreach (var file in workspace.Files)
            {
                Add(archive, file.Path, file.Content);
            }
        });
        var name = workspace.AssetSlug ?? Common.Text.SlugGenerator.Slugify(workspace.Name);
        return new ExportFile((name.Length > 0 ? name : "workspace") + "-workspace.zip", Zip, bytes);
    }

    /// <summary>The current versions of several assets, one folder per asset (owner only).</summary>
    public async Task<ExportFile> CollectionAsync(ExportCollectionInput input, CancellationToken cancellationToken)
    {
        var uids = (input.Uids ?? []).Distinct().ToList();
        if (uids.Count is 0 or > MaxCollection)
        {
            throw ApiException.Validation("Uids: choose between 1 and " + MaxCollection + " assets.");
        }

        var items = new List<(AssetDto Asset, VersionDetailDto Version)>();
        foreach (var uid in uids)
        {
            var asset = await assets.GetAsync(uid.ToString(), cancellationToken);
            if (asset.CurrentVersion is null)
            {
                continue;
            }

            items.Add((asset, await versions.GetAsync(uid, VersionService.Current, cancellationToken)));
        }

        var bytes = Write(archive =>
        {
            foreach (var (asset, version) in items)
            {
                WriteAsset(archive, asset.Slug + "/", asset, version);
            }
        });
        return new ExportFile("codeatlas-export.zip", Zip, bytes);
    }

    /// <summary>The manifest an export writes for one version (files and docs live next to it in the ZIP).</summary>
    public static AssetManifest ManifestOf(AssetDto asset, VersionDetailDto version) =>
        new(
            AssetManifest.FormatName,
            AssetManifest.CurrentFormatVersion,
            asset.Name,
            asset.Summary,
            asset.Type.Code,
            asset.Technology?.Code,
            asset.Category?.Name,
            asset.Visibility,
            asset.Tags.Select(t => t.Name).ToList(),
            version.Version,
            version.Dependencies.Select(d => new ManifestDependency(d.Kind, d.PackageName, d.VersionRange, d.Asset?.Slug)).ToList(),
            version.Properties.Select(p => new VersionPropertyInput(p.Name, p.Label, p.Kind, p.Schema, p.DefaultValue, p.IsRequired)).ToList(),
            version.Examples.Select(e => new VersionExampleInput(e.Title, e.Description, e.SampleCode, e.InputJson, e.ExpectedOutputJson)).ToList(),
            null,
            null);

    private static void WriteAsset(ZipArchive archive, string prefix, AssetDto asset, VersionDetailDto version)
    {
        Add(archive, prefix + AssetManifest.FileName, JsonSerializer.Serialize(ManifestOf(asset, version), ManifestJson));
        Add(archive, prefix + LicenseTexts.FileName, LicenseTexts.LicenseFile(asset));
        foreach (var file in version.Files)
        {
            Add(archive, prefix + "files/" + file.Path, file.Content);
        }

        WriteDocs(archive, prefix, version);
    }

    private static void WriteDocs(ZipArchive archive, string prefix, VersionDetailDto version)
    {
        foreach (var doc in version.Docs)
        {
            Add(archive, prefix + "docs/" + doc.Section + ".md", doc.Markdown);
        }
    }

    private static byte[] Write(Action<ZipArchive> fill)
    {
        using var stream = new MemoryStream();
        using (var archive = new ZipArchive(stream, ZipArchiveMode.Create, leaveOpen: true))
        {
            fill(archive);
        }

        return stream.ToArray();
    }

    private static void Add(ZipArchive archive, string path, string content)
    {
        var entry = archive.CreateEntry(path, CompressionLevel.Optimal);
        using var writer = entry.Open();
        writer.Write(Encoding.UTF8.GetBytes(content));
    }
}
