using System.Globalization;
using System.Text;
using System.Text.Json;
using CodeAtlas.Application.Common.Files;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Versions;

namespace CodeAtlas.Application.Features.Workspaces;

/// <summary>
/// A validated draft set: files (same rules as a version snapshot) plus the empty folders to keep (D-23).
/// Content and JSON are data only; nothing is compiled, evaluated or written to disk (D-06).
/// </summary>
public sealed record WorkspaceDraft(IReadOnlyList<SnapshotFile> Files, IReadOnlyList<string> Folders)
{
    public const int MaxFolders = 100;
    public const int MaxOpenTabs = 30;
    public const int MaxStateBytes = 8 * 1024;

    /// <summary>Validates a save; throws <c>VALIDATION_ERROR</c> listing every problem.</summary>
    public static WorkspaceDraft From(WorkspaceSaveInput input)
    {
        var errors = new List<string>();
        var files = VersionSnapshot.BuildFiles(input.Files ?? [], errors);
        var folders = BuildFolders(input.Folders ?? [], files, errors);
        if (errors.Count > 0)
        {
            throw ApiException.Validation(string.Join(" | ", errors));
        }

        return new WorkspaceDraft(files, folders);
    }

    /// <summary>True when both drafts hold the same files (path, language, content) and folders.</summary>
    public bool SameAs(WorkspaceDraft other) =>
        Files.Count == other.Files.Count
        && Files.Zip(other.Files).All(p => p.First.Path == p.Second.Path && p.First.Language == p.Second.Language && p.First.Sha256 == p.Second.Sha256)
        && Folders.SequenceEqual(other.Folders, StringComparer.Ordinal);

    /// <summary>
    /// Checks a JSON state value (layout or settings): an object of at most <see cref="MaxStateBytes"/>.
    /// Returns its compact text, or null when absent.
    /// </summary>
    public static string? StateJson(JsonElement? value, string field)
    {
        if (value is not { } element || element.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined)
        {
            return null;
        }

        if (element.ValueKind != JsonValueKind.Object)
        {
            throw ApiException.Validation(field + ": send a JSON object.");
        }

        var text = element.GetRawText();
        return Encoding.UTF8.GetByteCount(text) <= MaxStateBytes
            ? JsonSerializer.Serialize(element)
            : throw ApiException.Validation(field + ": at most " + (MaxStateBytes / 1024) + " KB.");
    }

    /// <summary>Parses stored JSON state for a response; null when absent.</summary>
    public static JsonElement? ParseState(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return null;
        }

        using var document = JsonDocument.Parse(json);
        return document.RootElement.Clone();
    }

    /// <summary>
    /// Keeps only folders that would otherwise vanish: valid, not a file, not under a file, and holding no
    /// file or other kept folder (those are implied by the deeper path).
    /// </summary>
    private static List<string> BuildFolders(IReadOnlyList<string> inputs, IReadOnlyList<SnapshotFile> files, List<string> errors)
    {
        if (inputs.Count > MaxFolders)
        {
            errors.Add("Folders: at most " + MaxFolders + " folders.");
        }

        var filePaths = new HashSet<string>(files.Select(f => f.Path), StringComparer.OrdinalIgnoreCase);
        foreach (var file in files)
        {
            if (Ancestors(file.Path).FirstOrDefault(filePaths.Contains) is { } clash)
            {
                errors.Add("Files: '" + clash + "' cannot be both a file and a folder.");
            }
        }

        var folders = new List<string>();
        for (var i = 0; i < inputs.Count; i++)
        {
            var field = "Folders[" + i.ToString(CultureInfo.InvariantCulture) + "]";
            if (AssetPath.Check(inputs[i], out var path) is { } problem)
            {
                errors.Add(field + ": " + problem);
            }
            else if (filePaths.Contains(path) || Ancestors(path).Any(filePaths.Contains))
            {
                errors.Add(field + ": '" + path + "' is already a file.");
            }
            else
            {
                folders.Add(path);
            }
        }

        if (AssetPath.FirstDuplicate(folders) is { } duplicate)
        {
            errors.Add("Folders: the path '" + duplicate + "' is used twice.");
        }

        var occupied = new HashSet<string>(
            files.SelectMany(f => Ancestors(f.Path)).Concat(folders.SelectMany(Ancestors)),
            StringComparer.OrdinalIgnoreCase);
        return folders.Where(f => !occupied.Contains(f)).Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(f => f, StringComparer.Ordinal).ToList();
    }

    /// <summary>The folder paths above <paramref name="path"/>: <c>a/b/c.ts</c> gives <c>a</c> and <c>a/b</c>.</summary>
    private static IEnumerable<string> Ancestors(string path)
    {
        for (var slash = path.IndexOf('/', StringComparison.Ordinal); slash > 0; slash = path.IndexOf('/', slash + 1))
        {
            yield return path[..slash];
        }
    }
}
