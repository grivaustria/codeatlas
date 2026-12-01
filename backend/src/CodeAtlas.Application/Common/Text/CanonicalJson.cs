using System.Text;
using System.Text.Json;

namespace CodeAtlas.Application.Common.Text;

/// <summary>
/// One canonical text per JSON value: no whitespace, object keys sorted (ordinal; the last of a repeated key
/// wins) and numbers written as decimals where they fit. PostgreSQL <c>jsonb</c> reorders keys and normalises
/// numbers, so stored JSON must be compared in this form, never as the text a client sent.
/// </summary>
public static class CanonicalJson
{
    public static string Write(JsonElement element)
    {
        using var stream = new MemoryStream();
        using (var writer = new Utf8JsonWriter(stream))
        {
            WriteValue(writer, element);
        }

        return Encoding.UTF8.GetString(stream.ToArray());
    }

    /// <summary>The canonical form of <paramref name="text"/>; null when blank. Throws <see cref="JsonException"/> when invalid.</summary>
    public static string? Normalize(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return null;
        }

        using var document = JsonDocument.Parse(text);
        return Write(document.RootElement);
    }

    private static void WriteValue(Utf8JsonWriter writer, JsonElement element)
    {
        if (element.ValueKind == JsonValueKind.Object)
        {
            writer.WriteStartObject();
            var properties = element.EnumerateObject()
                .GroupBy(p => p.Name, StringComparer.Ordinal)
                .Select(g => g.Last())
                .OrderBy(p => p.Name, StringComparer.Ordinal);
            foreach (var property in properties)
            {
                writer.WritePropertyName(property.Name);
                WriteValue(writer, property.Value);
            }

            writer.WriteEndObject();
            return;
        }

        if (element.ValueKind == JsonValueKind.Array)
        {
            writer.WriteStartArray();
            foreach (var item in element.EnumerateArray())
            {
                WriteValue(writer, item);
            }

            writer.WriteEndArray();
            return;
        }

        if (element.ValueKind == JsonValueKind.Number && element.TryGetDecimal(out var number))
        {
            writer.WriteNumberValue(number);
            return;
        }

        element.WriteTo(writer);
    }
}
