using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using CodeAtlas.Application.Common.Files;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Domain.Assets;

namespace CodeAtlas.Application.Features.Versions;

public sealed record SnapshotFile(string Path, string Language, string Content, int SizeBytes, string Sha256);

public sealed record SnapshotDoc(string Section, string Markdown);

public sealed record SnapshotExample(string Title, string? Description, string? SampleCode, string? InputJson, string? ExpectedOutputJson);

public sealed record SnapshotDependency(string Kind, string? PackageName, string? VersionRange, Guid? AssetUid);

/// <summary>
/// A validated, normalised version body. Content is treated as data only: JSON is parsed to check and
/// compact it, never evaluated; code is never compiled (D-06).
/// </summary>
public sealed partial record VersionSnapshot(
    IReadOnlyList<SnapshotFile> Files,
    IReadOnlyList<SnapshotDoc> Docs,
    IReadOnlyList<SnapshotExample> Examples,
    IReadOnlyList<SnapshotDependency> Dependencies)
{
    public const int MaxFiles = 50;
    public const int MaxFileBytes = 256 * 1024;
    public const int MaxDocBytes = 128 * 1024;
    public const int MaxExamples = 30;
    public const int MaxExampleBytes = 64 * 1024;
    public const int MaxDependencies = 50;

    private static readonly JsonSerializerOptions Compact = new() { WriteIndented = false };

    public static VersionSnapshot Empty { get; } = new([], [], [], []);

    /// <summary>Validates <paramref name="input"/>; throws <c>VALIDATION_ERROR</c> listing every problem.</summary>
    public static VersionSnapshot From(VersionInput input)
    {
        var errors = new List<string>();
        var files = BuildFiles(input.Files ?? [], errors);
        var docs = BuildDocs(input.Docs ?? [], errors);
        var examples = BuildExamples(input.Examples ?? [], errors);
        var dependencies = BuildDependencies(input.Dependencies ?? [], errors);
        if (errors.Count > 0)
        {
            throw ApiException.Validation(string.Join(" | ", errors));
        }

        return new VersionSnapshot(files, docs, examples, dependencies);
    }

    /// <summary>The snapshot stored in <paramref name="version"/> (children and dependency assets loaded).</summary>
    public static VersionSnapshot From(AssetVersion version) =>
        new(
            version.Files.OrderBy(f => f.Path, StringComparer.Ordinal)
                .Select(f => new SnapshotFile(f.Path, f.Language, f.Content, f.SizeBytes, f.Sha256)).ToList(),
            version.Documentation.OrderBy(d => SectionOrder(d.Section)).Select(d => new SnapshotDoc(d.Section, d.Markdown)).ToList(),
            version.Examples.OrderBy(e => e.SortOrder)
                .Select(e => new SnapshotExample(e.Title, e.Description, e.SampleCode, CompactJson(e.InputJson), CompactJson(e.ExpectedOutputJson))).ToList(),
            Sorted(version.Dependencies.Select(d => new SnapshotDependency(d.Kind, d.PackageName, d.VersionRange, d.DependsOnAsset?.Uid))));

    /// <summary>Hash of the whole snapshot; equal fingerprints mean nothing changed.</summary>
    public string Fingerprint() =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(this, Compact))));

    public static string Sha256Of(string content) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(content)));

    public static int SectionOrder(string section)
    {
        var index = DocSection.All.ToList().IndexOf(section);
        return index < 0 ? int.MaxValue : index;
    }

    /// <summary>
    /// Validates and normalises a file set (paths, size, language, duplicates), adding a message per problem to
    /// <paramref name="errors"/>. Shared by version snapshots and workspace drafts (D-20) so both obey the same rules.
    /// </summary>
    public static List<SnapshotFile> BuildFiles(IReadOnlyList<VersionFileInput> inputs, List<string> errors)
    {
        if (inputs.Count > MaxFiles)
        {
            errors.Add("Files: at most " + MaxFiles + " files.");
        }

        var files = new List<SnapshotFile>();
        for (var i = 0; i < inputs.Count; i++)
        {
            var field = "Files[" + i.ToString(CultureInfo.InvariantCulture) + "]";
            var input = inputs[i];
            if (AssetPath.Check(input.Path, out var path) is { } problem)
            {
                errors.Add(field + ".Path: " + problem);
                continue;
            }

            var content = input.Content ?? string.Empty;
            var size = Encoding.UTF8.GetByteCount(content);
            if (size > MaxFileBytes)
            {
                errors.Add(field + ".Content: a file may be at most " + (MaxFileBytes / 1024) + " KB.");
            }

            var language = string.IsNullOrWhiteSpace(input.Language) ? LanguageMap.FromPath(path) : input.Language.Trim().ToLowerInvariant();
            if (!LanguageId().IsMatch(language))
            {
                errors.Add(field + ".Language: use a language id such as 'typescript'.");
            }

            files.Add(new SnapshotFile(path, language, content, size, Sha256Of(content)));
        }

        if (AssetPath.FirstDuplicate(files.Select(f => f.Path)) is { } duplicate)
        {
            errors.Add("Files: the path '" + duplicate + "' is used twice.");
        }

        return files.OrderBy(f => f.Path, StringComparer.Ordinal).ToList();
    }

    private static List<SnapshotDoc> BuildDocs(IReadOnlyList<VersionDocInput> inputs, List<string> errors)
    {
        var docs = new List<SnapshotDoc>();
        for (var i = 0; i < inputs.Count; i++)
        {
            var field = "Docs[" + i.ToString(CultureInfo.InvariantCulture) + "]";
            var section = DocSection.All.FirstOrDefault(s => string.Equals(s, inputs[i].Section?.Trim(), StringComparison.OrdinalIgnoreCase));
            if (section is null)
            {
                errors.Add(field + ".Section: use one of " + string.Join(", ", DocSection.All) + ".");
                continue;
            }

            var markdown = (inputs[i].Markdown ?? string.Empty).TrimEnd();
            if (markdown.Trim().Length == 0)
            {
                continue; // An empty section is simply absent.
            }

            if (Encoding.UTF8.GetByteCount(markdown) > MaxDocBytes)
            {
                errors.Add(field + ".Markdown: a section may be at most " + (MaxDocBytes / 1024) + " KB.");
            }

            if (docs.Any(d => d.Section == section))
            {
                errors.Add(field + ".Section: '" + section + "' appears twice.");
                continue;
            }

            docs.Add(new SnapshotDoc(section, markdown));
        }

        return docs.OrderBy(d => SectionOrder(d.Section)).ToList();
    }

    private static List<SnapshotExample> BuildExamples(IReadOnlyList<VersionExampleInput> inputs, List<string> errors)
    {
        if (inputs.Count > MaxExamples)
        {
            errors.Add("Examples: at most " + MaxExamples + " examples per version.");
        }

        var examples = new List<SnapshotExample>();
        for (var i = 0; i < inputs.Count; i++)
        {
            var field = "Examples[" + i.ToString(CultureInfo.InvariantCulture) + "]";
            var input = inputs[i];
            var title = (input.Title ?? string.Empty).Trim();
            if (title.Length is 0 or > 120)
            {
                errors.Add(field + ".Title: enter a title of at most 120 characters.");
            }

            var code = string.IsNullOrWhiteSpace(input.SampleCode) ? null : input.SampleCode.TrimEnd();
            if (code is not null && Encoding.UTF8.GetByteCount(code) > MaxExampleBytes)
            {
                errors.Add(field + ".SampleCode: at most " + (MaxExampleBytes / 1024) + " KB.");
            }

            var description = string.IsNullOrWhiteSpace(input.Description) ? null : input.Description.Trim();
            examples.Add(new SnapshotExample(
                title,
                description,
                code,
                Json(input.InputJson, field + ".InputJson", errors),
                Json(input.ExpectedOutputJson, field + ".ExpectedOutputJson", errors)));
        }

        return examples;
    }

    private static List<SnapshotDependency> BuildDependencies(IReadOnlyList<VersionDependencyInput> inputs, List<string> errors)
    {
        if (inputs.Count > MaxDependencies)
        {
            errors.Add("Dependencies: at most " + MaxDependencies + " per version.");
        }

        var dependencies = new List<SnapshotDependency>();
        for (var i = 0; i < inputs.Count; i++)
        {
            var field = "Dependencies[" + i.ToString(CultureInfo.InvariantCulture) + "]";
            var input = inputs[i];
            var kind = (input.Kind ?? string.Empty).Trim().ToLowerInvariant();
            if (kind == DependencyKind.Asset)
            {
                if (input.DependsOnAssetUid is not { } uid)
                {
                    errors.Add(field + ".DependsOnAssetUid: choose the asset this depends on.");
                    continue;
                }

                dependencies.Add(new SnapshotDependency(kind, null, null, uid));
                continue;
            }

            var name = (input.PackageName ?? string.Empty).Trim();
            var nameOk = kind == DependencyKind.Npm ? NpmName().IsMatch(name) : kind == DependencyKind.NuGet && NuGetName().IsMatch(name);
            if (!DependencyKind.All.Contains(kind))
            {
                errors.Add(field + ".Kind: use npm, nuget or asset.");
                continue;
            }

            if (!nameOk)
            {
                errors.Add(field + ".PackageName: enter a valid " + kind + " package name.");
                continue;
            }

            var range = string.IsNullOrWhiteSpace(input.VersionRange) ? null : input.VersionRange.Trim();
            if (range is not null && !VersionRange().IsMatch(range))
            {
                errors.Add(field + ".VersionRange: use a version range such as ^1.2.0 (at most 64 characters).");
            }

            dependencies.Add(new SnapshotDependency(kind, name, range, null));
        }

        var keys = dependencies.Select(d => d.Kind + ":" + (d.PackageName?.ToLowerInvariant() ?? d.AssetUid?.ToString()));
        if (keys.GroupBy(k => k).FirstOrDefault(g => g.Count() > 1) is { } repeated)
        {
            errors.Add("Dependencies: '" + repeated.Key + "' is listed twice.");
        }

        return Sorted(dependencies);
    }

    private static List<SnapshotDependency> Sorted(IEnumerable<SnapshotDependency> dependencies) =>
        dependencies.OrderBy(d => d.Kind, StringComparer.Ordinal)
            .ThenBy(d => d.PackageName ?? string.Empty, StringComparer.Ordinal)
            .ThenBy(d => d.AssetUid).ToList();

    /// <summary>Checks and compacts a JSON value; null when blank. Never evaluated.</summary>
    private static string? Json(string? text, string field, List<string> errors)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return null;
        }

        if (Encoding.UTF8.GetByteCount(text) > MaxExampleBytes)
        {
            errors.Add(field + ": at most " + (MaxExampleBytes / 1024) + " KB.");
            return null;
        }

        try
        {
            return CompactJson(text);
        }
        catch (JsonException)
        {
            errors.Add(field + ": enter valid JSON.");
            return null;
        }
    }

    private static string? CompactJson(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return null;
        }

        using var document = JsonDocument.Parse(text);
        return JsonSerializer.Serialize(document.RootElement, Compact);
    }

    [GeneratedRegex("^[a-z0-9+#.-]{1,32}$")]
    private static partial Regex LanguageId();

    // npm's rules: lower case, optional scope, at most 214 characters.
    [GeneratedRegex(@"^(?=.{1,214}$)(@[a-z0-9-~][a-z0-9-._~]*/)?[a-z0-9-~][a-z0-9-._~]*$")]
    private static partial Regex NpmName();

    [GeneratedRegex(@"^[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}$")]
    private static partial Regex NuGetName();

    [GeneratedRegex(@"^[0-9A-Za-z.^~<>=*|\-+ \[\](),]{1,64}$")]
    private static partial Regex VersionRange();
}
