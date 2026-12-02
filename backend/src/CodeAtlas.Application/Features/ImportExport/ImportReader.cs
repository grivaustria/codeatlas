using System.Text.Json;
using CodeAtlas.Application.Common.Files;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Versions;
using CodeAtlas.Application.Features.Licenses;
using CodeAtlas.Domain.Assets;

namespace CodeAtlas.Application.Features.ImportExport;

/// <summary>An asset as read from an upload, before any lookup in the database.</summary>
public sealed record ImportDraft(
    string Name,
    string Summary,
    string TypeCode,
    string? TechnologyCode,
    string? CategoryName,
    string Visibility,
    IReadOnlyList<string> Tags,
    IReadOnlyList<VersionFileInput> Files,
    IReadOnlyList<VersionDocInput> Docs,
    IReadOnlyList<VersionExampleInput> Examples,
    IReadOnlyList<ManifestDependency> Dependencies,
    IReadOnlyList<VersionPropertyInput> Properties,
    IReadOnlyList<string> Warnings);

public sealed record ImportBatch(IReadOnlyList<ImportDraft> Drafts, IReadOnlyList<string> Warnings);

/// <summary>
/// Turns an upload into asset drafts (D-44): one ZIP (a project, or CodeAtlas exports with <c>codeatlas.json</c>
/// manifests), one manifest JSON, or loose source files. Pure and in memory: content is data, never executed.
/// </summary>
public static class ImportReader
{
    public const string DefaultType = "snippet";

    private static readonly JsonSerializerOptions ManifestJson = new(JsonSerializerDefaults.Web) { MaxDepth = 32 };

    public static ImportBatch Read(IReadOnlyList<UploadedFile> uploads)
    {
        if (uploads.Count == 0)
        {
            throw ApiException.Validation("Choose a file to import.");
        }

        if (uploads.Count > VersionSnapshot.MaxFiles)
        {
            throw ApiException.Validation("Upload at most " + VersionSnapshot.MaxFiles + " files at once, or one ZIP.");
        }

        if (uploads.Any(u => u.Content.LongLength > ArchiveReader.MaxUploadBytes))
        {
            throw new ApiException(413, ErrorCodes.FileTooLarge, "Uploads must be " + (ArchiveReader.MaxUploadBytes / 1024 / 1024) + " MB or smaller.");
        }

        var names = uploads.Select(u => FileNameOf(u.FileName)).ToList();
        var zips = names.Count(n => n.EndsWith(".zip", StringComparison.OrdinalIgnoreCase));
        if (zips > 0)
        {
            return uploads.Count == 1
                ? FromZip(names[0], uploads[0].Content)
                : throw ApiException.Validation("Upload one ZIP on its own, not together with other files.");
        }

        if (uploads.Count == 1 && names[0].EndsWith(".json", StringComparison.OrdinalIgnoreCase) && TryManifest(uploads[0].Content) is { } manifest)
        {
            return new ImportBatch([FromManifest(manifest, names[0], [], [])], []);
        }

        return FromLooseFiles(names, uploads);
    }

    /// <summary>The bare file name, with any client-side folder dropped (it is untrusted).</summary>
    public static string FileNameOf(string fileName) => Path.GetFileName((fileName ?? string.Empty).Replace('\\', '/').Split('/')[^1]).Trim();

    private static ImportBatch FromZip(string zipName, byte[] content)
    {
        using var stream = new MemoryStream(content, writable: false);
        var archive = ArchiveReader.Read(stream);
        var manifests = archive.Entries.Where(e => IsManifestPath(e.Path)).OrderBy(e => e.Path, StringComparer.Ordinal).ToList();
        if (manifests.Count == 0)
        {
            return new ImportBatch([FromProject(zipName, archive.Entries)], archive.Warnings);
        }

        var warnings = archive.Warnings.ToList();
        var claimed = new HashSet<string>(StringComparer.Ordinal);
        var drafts = new List<ImportDraft>();
        foreach (var entry in manifests)
        {
            claimed.Add(entry.Path);
            var prefix = entry.Path[..^AssetManifest.FileName.Length];
            var manifest = ParseManifest(entry.Content, entry.Path);
            var files = new List<VersionFileInput>();
            var docs = new List<VersionDocInput>();
            foreach (var item in archive.Entries.Where(e => e.Path.StartsWith(prefix, StringComparison.Ordinal) && !claimed.Contains(e.Path)))
            {
                var relative = item.Path[prefix.Length..];
                if (relative.StartsWith("files/", StringComparison.Ordinal))
                {
                    files.Add(new VersionFileInput(relative["files/".Length..], null, item.Content));
                    claimed.Add(item.Path);
                }
                else if (relative.StartsWith("docs/", StringComparison.Ordinal) && relative.EndsWith(".md", StringComparison.Ordinal) && relative.Count(c => c == '/') == 1)
                {
                    docs.Add(new VersionDocInput(relative["docs/".Length..^".md".Length], item.Content));
                    claimed.Add(item.Path);
                }
                else if (relative == LicenseTexts.FileName)
                {
                    // Written by every export (legal Phase 3b). Not imported: the owner chooses the licence on import.
                    claimed.Add(item.Path);
                }
            }

            drafts.Add(FromManifest(manifest, prefix.Length > 0 ? prefix.TrimEnd('/') : zipName, files, docs));
        }

        warnings.AddRange(archive.Entries.Where(e => !claimed.Contains(e.Path)).Select(e => e.Path + ": skipped (not part of an exported asset)."));
        return new ImportBatch(drafts, warnings);
    }

    /// <summary><c>codeatlas.json</c> at the root (one asset) or one folder down (a collection export).</summary>
    private static bool IsManifestPath(string path) =>
        path == AssetManifest.FileName || (path.EndsWith("/" + AssetManifest.FileName, StringComparison.Ordinal) && path.Count(c => c == '/') == 1);

    private static ImportDraft FromProject(string zipName, IReadOnlyList<UploadEntry> entries)
    {
        // A ZIP of a folder (as GitHub and most tools produce) has one top folder: it names the asset.
        var top = entries.Count > 0 && entries.All(e => e.Path.Contains('/', StringComparison.Ordinal))
            ? entries[0].Path.Split('/')[0]
            : null;
        if (top is not null && entries.Any(e => !e.Path.StartsWith(top + "/", StringComparison.Ordinal)))
        {
            top = null;
        }

        var files = entries.Select(e => new VersionFileInput(top is null ? e.Path : e.Path[(top.Length + 1)..], null, e.Content)).ToList();
        return Draft(Humanize(top ?? Stem(zipName)), "Imported from " + zipName + ".", files, []);
    }

    private static ImportBatch FromLooseFiles(List<string> names, IReadOnlyList<UploadedFile> uploads)
    {
        var files = new List<VersionFileInput>();
        var warnings = new List<string>();
        for (var i = 0; i < uploads.Count; i++)
        {
            var name = names[i];
            if (!SourceFileRules.IsSourcePath(name))
            {
                warnings.Add(name + ": skipped (not a source file type).");
                continue;
            }

            if (uploads[i].Content.Length > VersionSnapshot.MaxFileBytes)
            {
                warnings.Add(name + ": skipped (larger than " + (VersionSnapshot.MaxFileBytes / 1024) + " KB).");
                continue;
            }

            if (SourceFileRules.DecodeText(uploads[i].Content) is not { } text)
            {
                warnings.Add(name + ": skipped (binary content).");
                continue;
            }

            files.Add(new VersionFileInput(name, null, text));
        }

        if (files.Count == 0)
        {
            throw ApiException.Validation("None of the uploaded files is a source file. " + string.Join(" ", warnings));
        }

        var first = files[0].Path;
        return new ImportBatch([Draft(Humanize(Stem(first)), "Imported from " + first + ".", files, [])], warnings);
    }

    private static ImportDraft Draft(string name, string summary, List<VersionFileInput> files, List<string> warnings)
    {
        var (type, technology) = Guess(files.Select(f => f.Path).ToList());
        return new ImportDraft(Cut(name, 120), Cut(summary, 500), type, technology, null, AssetVisibility.Private, [], files, [], [], [], [], warnings);
    }

    private static ImportDraft FromManifest(AssetManifest manifest, string fallbackName, List<VersionFileInput> files, List<VersionDocInput> docs)
    {
        var warnings = new List<string>();
        if (manifest.FormatVersion is { } version && version > AssetManifest.CurrentFormatVersion)
        {
            warnings.Add("The manifest uses format version " + version + "; fields this version does not know are ignored.");
        }

        var allFiles = (manifest.Files ?? []).Concat(files).ToList();
        var (guessedType, guessedTechnology) = Guess(allFiles.Select(f => f.Path ?? string.Empty).ToList());
        var name = string.IsNullOrWhiteSpace(manifest.Name) ? Humanize(Stem(fallbackName)) : manifest.Name.Trim();
        var visibility = manifest.Visibility is AssetVisibility.Public ? AssetVisibility.Public : AssetVisibility.Private;
        return new ImportDraft(
            Cut(name, 120),
            Cut(string.IsNullOrWhiteSpace(manifest.Summary) ? "Imported from " + fallbackName + "." : manifest.Summary.Trim(), 500),
            string.IsNullOrWhiteSpace(manifest.Type) ? guessedType : manifest.Type.Trim(),
            string.IsNullOrWhiteSpace(manifest.Technology) ? guessedTechnology : manifest.Technology.Trim(),
            string.IsNullOrWhiteSpace(manifest.Category) ? null : manifest.Category.Trim(),
            visibility,
            (manifest.Tags ?? []).Where(t => !string.IsNullOrWhiteSpace(t)).Select(t => Cut(t.Trim(), 40)).Distinct(StringComparer.OrdinalIgnoreCase).Take(20).ToList(),
            allFiles,
            (manifest.Docs ?? []).Concat(docs).ToList(),
            manifest.Examples ?? [],
            manifest.Dependencies ?? [],
            manifest.Properties ?? [],
            warnings);
    }

    private static AssetManifest? TryManifest(byte[] content)
    {
        if (SourceFileRules.DecodeText(content) is not { } text)
        {
            return null;
        }

        try
        {
            var manifest = JsonSerializer.Deserialize<AssetManifest>(text, ManifestJson);
            return manifest?.Format == AssetManifest.FormatName ? manifest : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private static AssetManifest ParseManifest(string text, string path)
    {
        try
        {
            var manifest = JsonSerializer.Deserialize<AssetManifest>(text, ManifestJson);
            return manifest is not null && manifest.Format == AssetManifest.FormatName
                ? manifest
                : throw ApiException.Validation(path + ": not a CodeAtlas manifest (\"format\" must be \"" + AssetManifest.FormatName + "\").");
        }
        catch (JsonException problem)
        {
            throw ApiException.Validation(path + ": not valid JSON (line " + ((problem.LineNumber ?? 0) + 1) + ").");
        }
    }

    /// <summary>A first guess the owner can change in the preview: technology by the most common extension.</summary>
    internal static (string Type, string? Technology) Guess(IReadOnlyList<string> paths)
    {
        var technology = paths
            .Select(TechnologyOf)
            .Where(t => t is not null)
            .GroupBy(t => t)
            .OrderByDescending(g => g.Count())
            .ThenBy(g => g.Key, StringComparer.Ordinal)
            .Select(g => g.Key)
            .FirstOrDefault();
        var hook = paths.Select(p => Stem(FileNameOf(p))).Any(s => s.Length > 4 && s.StartsWith("use", StringComparison.Ordinal) && (char.IsUpper(s[3]) || s[3] == '-'));
        var type = (technology, hook) switch
        {
            ("react", true) or ("typescript", true) => "hook",
            ("react", false) => "component",
            _ => DefaultType,
        };
        return (type, technology);
    }

    private static string? TechnologyOf(string path) => Path.GetExtension(path).ToLowerInvariant() switch
    {
        ".tsx" or ".jsx" => "react",
        ".ts" or ".mts" or ".cts" => "typescript",
        ".js" or ".mjs" or ".cjs" => "javascript",
        ".cs" => "csharp",
        ".sql" => "sql",
        ".css" or ".scss" => "css",
        _ => null,
    };

    private static string Stem(string fileName)
    {
        var name = FileNameOf(fileName);
        var dot = name.LastIndexOf('.');
        return dot > 0 ? name[..dot] : name;
    }

    /// <summary><c>format-bytes</c> → <c>Format bytes</c>.</summary>
    private static string Humanize(string stem)
    {
        var words = stem.Replace('-', ' ').Replace('_', ' ').Trim();
        return words.Length == 0 ? "Imported asset" : char.ToUpperInvariant(words[0]) + words[1..];
    }

    private static string Cut(string value, int max) => value.Length <= max ? value : value[..max];
}
