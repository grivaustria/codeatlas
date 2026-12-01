using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using CodeAtlas.Application.Common.Text;
using CodeAtlas.Domain.Assets;

namespace CodeAtlas.Application.Features.Versions;

/// <summary>A validated property: schema and default are compacted JSON text (or null).</summary>
public sealed record SnapshotProperty(string Name, string Label, string Kind, string? SchemaJson, string? DefaultValueJson, bool IsRequired);

/// <summary>
/// Property schema rules (D-32). Schemas and defaults are JSON data: parsed to check their shape and compacted,
/// never evaluated (D-06).
/// </summary>
public static partial class PropertyRules
{
    public const int MaxProperties = 40;
    public const int MaxOptions = 50;
    public const int MaxJsonBytes = 16 * 1024;

    private static readonly HashSet<string> Reserved = new(StringComparer.Ordinal) { "key", "ref" };

    private static readonly Dictionary<string, string[]> SchemaKeys = new(StringComparer.Ordinal)
    {
        [PropertyKind.Text] = ["maxLength", "multiline"],
        [PropertyKind.Number] = ["min", "max", "step"],
        [PropertyKind.Boolean] = [],
        [PropertyKind.Select] = ["options"],
        [PropertyKind.MultiSelect] = ["options"],
        [PropertyKind.Color] = [],
        [PropertyKind.ObjectValue] = [],
        [PropertyKind.Array] = ["itemKind"],
    };

    private static readonly string[] NumberKeys = ["min", "max", "step"];

    private static readonly string[] ItemKinds = [PropertyKind.Text, PropertyKind.Number, PropertyKind.Boolean];

    public static List<SnapshotProperty> Build(IReadOnlyList<VersionPropertyInput> inputs, List<string> errors)
    {
        if (inputs.Count > MaxProperties)
        {
            errors.Add("Properties: at most " + MaxProperties + " per version.");
        }

        var properties = new List<SnapshotProperty>();
        for (var i = 0; i < inputs.Count; i++)
        {
            if (BuildOne(inputs[i], "Properties[" + i.ToString(CultureInfo.InvariantCulture) + "]", errors) is { } property)
            {
                properties.Add(property);
            }
        }

        if (properties.GroupBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault(g => g.Count() > 1) is { } repeated)
        {
            errors.Add("Properties: the name '" + repeated.Key + "' is used twice.");
        }

        return properties;
    }

    /// <summary>The stored properties in their saved order.</summary>
    public static List<SnapshotProperty> From(IEnumerable<AssetProperty> stored) =>
        stored.OrderBy(p => p.SortOrder)
            .Select(p => new SnapshotProperty(p.Name, p.Label, p.Kind, Compact(p.SchemaJson), Compact(p.DefaultValueJson), p.IsRequired))
            .ToList();

    /// <summary>Parses stored JSON for a response; null when absent.</summary>
    public static JsonElement? Element(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return null;
        }

        using var document = JsonDocument.Parse(json);
        return document.RootElement.Clone();
    }

    private static SnapshotProperty? BuildOne(VersionPropertyInput input, string field, List<string> errors)
    {
        var name = (input.Name ?? string.Empty).Trim();
        var kind = (input.Kind ?? string.Empty).Trim().ToLowerInvariant();
        var label = string.IsNullOrWhiteSpace(input.Label) ? name : input.Label.Trim();
        var problems = new List<string>();
        if (!Identifier().IsMatch(name) || Reserved.Contains(name))
        {
            problems.Add(field + ".Name: use a JavaScript identifier such as 'title' (at most 64 characters; not key or ref).");
        }

        if (label.Length > 64)
        {
            problems.Add(field + ".Label: at most 64 characters.");
        }

        if (!SchemaKeys.TryGetValue(kind, out var allowedKeys))
        {
            errors.AddRange(problems);
            errors.Add(field + ".Kind: use one of " + string.Join(", ", PropertyKind.All) + ".");
            return null;
        }

        var schema = Normalize(input.Schema, field + ".Schema", problems);
        if (schema is { } s)
        {
            CheckSchema(kind, s, allowedKeys, field + ".Schema", problems);
        }
        else if (kind is PropertyKind.Select or PropertyKind.MultiSelect)
        {
            problems.Add(field + ".Schema: list the choices in options.");
        }

        var value = Normalize(input.DefaultValue, field + ".DefaultValue", problems);
        if (value is { } v && problems.Count == 0 && CheckValue(kind, schema, v) is { } valueProblem)
        {
            problems.Add(field + ".DefaultValue: " + valueProblem);
        }

        errors.AddRange(problems);
        return problems.Count > 0
            ? null
            : new SnapshotProperty(name, label, kind, Serialize(schema), Serialize(value), input.IsRequired);
    }

    /// <summary>Null and JSON null mean "absent"; anything too large is refused.</summary>
    private static JsonElement? Normalize(JsonElement? element, string field, List<string> problems)
    {
        if (element is not { } e || e.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined)
        {
            return null;
        }

        if (Encoding.UTF8.GetByteCount(e.GetRawText()) > MaxJsonBytes)
        {
            problems.Add(field + ": at most " + (MaxJsonBytes / 1024) + " KB.");
            return null;
        }

        return e;
    }

    private static void CheckSchema(string kind, JsonElement schema, string[] allowedKeys, string field, List<string> problems)
    {
        if (schema.ValueKind != JsonValueKind.Object)
        {
            problems.Add(field + ": must be a JSON object.");
            return;
        }

        var unknown = schema.EnumerateObject().Select(p => p.Name).Where(n => !allowedKeys.Contains(n)).ToList();
        if (unknown.Count > 0)
        {
            problems.Add(field + ": '" + unknown[0] + "' is not an option of a " + kind + " property.");
        }

        var problem = kind switch
        {
            PropertyKind.Text => StringSchemaProblem(schema),
            PropertyKind.Number => NumberSchemaProblem(schema),
            PropertyKind.Select or PropertyKind.MultiSelect => OptionsProblem(schema),
            PropertyKind.Array => ItemKindProblem(schema),
            _ => null,
        };
        if (problem is not null)
        {
            problems.Add(field + ": " + problem);
        }
    }

    private static string? StringSchemaProblem(JsonElement schema)
    {
        if (schema.TryGetProperty("maxLength", out var max) && !(max.TryGetInt32(out var n) && n is >= 1 and <= 100_000))
        {
            return "maxLength must be a whole number from 1 to 100000.";
        }

        return schema.TryGetProperty("multiline", out var multiline) && multiline.ValueKind is not (JsonValueKind.True or JsonValueKind.False)
            ? "multiline must be true or false."
            : null;
    }

    private static string? NumberSchemaProblem(JsonElement schema)
    {
        double? Read(string key) => schema.TryGetProperty(key, out var e) && e.ValueKind == JsonValueKind.Number ? e.GetDouble() : null;
        var invalid = NumberKeys
            .FirstOrDefault(k => schema.TryGetProperty(k, out var e) && e.ValueKind != JsonValueKind.Number);
        if (invalid is not null)
        {
            return invalid + " must be a number.";
        }

        if (Read("min") is { } min && Read("max") is { } max && min > max)
        {
            return "min must not be greater than max.";
        }

        return Read("step") is { } step && step <= 0 ? "step must be greater than 0." : null;
    }

    private static string? OptionsProblem(JsonElement schema)
    {
        if (!schema.TryGetProperty("options", out var options) || options.ValueKind != JsonValueKind.Array)
        {
            return "list the choices in options.";
        }

        var values = options.EnumerateArray().ToList();
        if (values.Count is 0 or > MaxOptions)
        {
            return "options needs 1 to " + MaxOptions + " choices.";
        }

        if (values.Any(v => v.ValueKind != JsonValueKind.String || v.GetString()!.Trim().Length is 0 or > 100))
        {
            return "each option must be text of 1 to 100 characters.";
        }

        return values.Select(v => v.GetString()).Distinct(StringComparer.Ordinal).Count() != values.Count
            ? "options must not repeat."
            : null;
    }

    private static string? ItemKindProblem(JsonElement schema) =>
        schema.TryGetProperty("itemKind", out var item) && !(item.ValueKind == JsonValueKind.String && ItemKinds.Contains(item.GetString()))
            ? "itemKind must be string, number or boolean."
            : null;

    /// <summary>Checks a value (a default) against the kind and schema; null when it fits.</summary>
    public static string? CheckValue(string kind, JsonElement? schema, JsonElement value) =>
        kind switch
        {
            PropertyKind.Text => value.ValueKind != JsonValueKind.String
                ? "must be text."
                : Number(schema, "maxLength") is { } max && value.GetString()!.Length > max ? "longer than maxLength." : null,
            PropertyKind.Number => NumberValueProblem(schema, value),
            PropertyKind.Boolean => value.ValueKind is JsonValueKind.True or JsonValueKind.False ? null : "must be true or false.",
            PropertyKind.Select => value.ValueKind == JsonValueKind.String && Options(schema).Contains(value.GetString()!)
                ? null
                : "must be one of the options.",
            PropertyKind.MultiSelect => MultiSelectProblem(schema, value),
            PropertyKind.Color => value.ValueKind == JsonValueKind.String && Color().IsMatch(value.GetString()!)
                ? null
                : "must be a colour such as #3366ff.",
            PropertyKind.ObjectValue => value.ValueKind == JsonValueKind.Object ? null : "must be a JSON object.",
            PropertyKind.Array => ArrayProblem(schema, value),
            _ => "unknown kind.",
        };

    private static string? NumberValueProblem(JsonElement? schema, JsonElement value)
    {
        if (value.ValueKind != JsonValueKind.Number)
        {
            return "must be a number.";
        }

        var n = value.GetDouble();
        if (Number(schema, "min") is { } min && n < min)
        {
            return "is below min.";
        }

        return Number(schema, "max") is { } max && n > max ? "is above max." : null;
    }

    private static string? MultiSelectProblem(JsonElement? schema, JsonElement value)
    {
        if (value.ValueKind != JsonValueKind.Array)
        {
            return "must be a list of options.";
        }

        var options = Options(schema);
        var items = value.EnumerateArray().ToList();
        if (items.Any(i => i.ValueKind != JsonValueKind.String || !options.Contains(i.GetString()!)))
        {
            return "every item must be one of the options.";
        }

        return items.Select(i => i.GetString()).Distinct(StringComparer.Ordinal).Count() != items.Count ? "items must not repeat." : null;
    }

    private static string? ArrayProblem(JsonElement? schema, JsonElement value)
    {
        if (value.ValueKind != JsonValueKind.Array)
        {
            return "must be a JSON array.";
        }

        var itemKind = schema is { } s && s.TryGetProperty("itemKind", out var k) ? k.GetString() : null;
        var expected = itemKind switch
        {
            PropertyKind.Text => JsonValueKind.String,
            PropertyKind.Number => JsonValueKind.Number,
            _ => JsonValueKind.Undefined,
        };
        bool Fits(JsonElement item) =>
            itemKind switch
            {
                null => true,
                PropertyKind.Boolean => item.ValueKind is JsonValueKind.True or JsonValueKind.False,
                _ => item.ValueKind == expected,
            };
        return value.EnumerateArray().All(Fits) ? null : "every item must be a " + itemKind + ".";
    }

    private static double? Number(JsonElement? schema, string key) =>
        schema is { } s && s.TryGetProperty(key, out var e) && e.ValueKind == JsonValueKind.Number ? e.GetDouble() : null;

    private static HashSet<string> Options(JsonElement? schema) =>
        schema is { } s && s.TryGetProperty("options", out var o) && o.ValueKind == JsonValueKind.Array
            ? o.EnumerateArray().Where(e => e.ValueKind == JsonValueKind.String).Select(e => e.GetString()!).ToHashSet(StringComparer.Ordinal)
            : [];

    // Canonical text: jsonb reorders keys, so stored and new values only compare equal in this form.
    private static string? Serialize(JsonElement? element) => element is { } e ? CanonicalJson.Write(e) : null;

    private static string? Compact(string? json) => CanonicalJson.Normalize(json);

    [GeneratedRegex("^[A-Za-z_$][A-Za-z0-9_$]{0,63}$")]
    private static partial Regex Identifier();

    [GeneratedRegex("^#[0-9a-fA-F]{6}$")]
    private static partial Regex Color();
}
