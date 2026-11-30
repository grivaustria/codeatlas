using System.Globalization;
using System.Text;

namespace CodeAtlas.Application.Common.Text;

public static class SlugGenerator
{
    public const int MaxLength = 80;

    /// <summary><c>"Data Table (v2)!"</c> → <c>"data-table-v2"</c>. Accents are folded; empty input gives <c>"item"</c>.</summary>
    public static string Slugify(string text)
    {
        var normalized = (text ?? string.Empty).Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(normalized.Length);
        var dash = false;
        foreach (var c in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            if (char.IsAsciiLetterOrDigit(c))
            {
                builder.Append(char.ToLowerInvariant(c));
                dash = false;
            }
            else if (!dash && builder.Length > 0)
            {
                builder.Append('-');
                dash = true;
            }
        }

        var slug = builder.ToString().Trim('-');
        if (slug.Length > MaxLength)
        {
            slug = slug[..MaxLength].TrimEnd('-');
        }

        return slug.Length == 0 ? "item" : slug;
    }

    /// <summary>The slug, or <c>slug-2</c>, <c>slug-3</c>… — the first one not in <paramref name="taken"/>.</summary>
    public static string MakeUnique(string slug, IReadOnlyCollection<string> taken)
    {
        if (!taken.Contains(slug))
        {
            return slug;
        }

        for (var n = 2; ; n++)
        {
            var candidate = slug + "-" + n.ToString(CultureInfo.InvariantCulture);
            if (!taken.Contains(candidate))
            {
                return candidate;
            }
        }
    }
}
