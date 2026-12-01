using System.Text.Json;

namespace CodeAtlas.Application.Features.Versions;

/// <summary>One compared entry: a file, a documentation section or the property list (D-42).</summary>
public sealed record VersionDiffEntryDto(string Path, string Kind, string Status, string? FromText, string? ToText);

public static class DiffStatus
{
    public const string Added = "added";
    public const string Removed = "removed";
    public const string Modified = "modified";
    public const string Unchanged = "unchanged";
}

/// <summary>
/// Compares two snapshots as text (D-42): files by path, documentation sections as <c>docs/&lt;section&gt;.md</c>
/// and the properties as one indented <c>properties.json</c>. Pure: nothing is evaluated.
/// </summary>
public static class VersionDiff
{
    public const string PropertiesPath = "properties.json";

    private static readonly JsonSerializerOptions Indented = new() { WriteIndented = true };

    public static IReadOnlyList<VersionDiffEntryDto> Build(VersionSnapshot from, VersionSnapshot to)
    {
        var files = Compare(
            "file",
            from.Files.ToDictionary(f => f.Path, f => f.Content, StringComparer.Ordinal),
            to.Files.ToDictionary(f => f.Path, f => f.Content, StringComparer.Ordinal),
            keys => keys.OrderBy(k => k, StringComparer.Ordinal));
        var docs = Compare(
            "doc",
            from.Docs.ToDictionary(d => DocPath(d.Section), d => d.Markdown, StringComparer.Ordinal),
            to.Docs.ToDictionary(d => DocPath(d.Section), d => d.Markdown, StringComparer.Ordinal),
            keys => keys.OrderBy(k => VersionSnapshot.SectionOrder(k["docs/".Length..^".md".Length])));
        var properties = Compare(
            "properties",
            PropertiesText(from.Properties),
            PropertiesText(to.Properties),
            keys => keys);
        return [.. files, .. docs, .. properties];
    }

    private static string DocPath(string section) => "docs/" + section + ".md";

    private static Dictionary<string, string> PropertiesText(IReadOnlyList<SnapshotProperty> properties)
    {
        if (properties.Count == 0)
        {
            return new Dictionary<string, string>(StringComparer.Ordinal);
        }

        var shaped = properties.Select(p => new
        {
            name = p.Name,
            label = p.Label,
            kind = p.Kind,
            schema = PropertyRules.Element(p.SchemaJson),
            defaultValue = PropertyRules.Element(p.DefaultValueJson),
            isRequired = p.IsRequired,
        });
        return new Dictionary<string, string>(StringComparer.Ordinal) { [PropertiesPath] = JsonSerializer.Serialize(shaped, Indented) + "\n" };
    }

    private static List<VersionDiffEntryDto> Compare(
        string kind,
        Dictionary<string, string> from,
        Dictionary<string, string> to,
        Func<IEnumerable<string>, IEnumerable<string>> order)
    {
        var keys = order(from.Keys.Union(to.Keys, StringComparer.Ordinal));
        return keys.Select(key =>
        {
            var before = from.GetValueOrDefault(key);
            var after = to.GetValueOrDefault(key);
            var status = before is null ? DiffStatus.Added
                : after is null ? DiffStatus.Removed
                : string.Equals(before, after, StringComparison.Ordinal) ? DiffStatus.Unchanged
                : DiffStatus.Modified;
            return new VersionDiffEntryDto(key, kind, status, before, after);
        }).ToList();
    }
}
