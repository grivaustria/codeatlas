using System.Text.RegularExpressions;

namespace CodeAtlas.Application.Common.Files;

/// <summary>
/// Validates and normalises a file path inside an asset or workspace: relative, forward slashes, no
/// <c>.</c> or <c>..</c> segments, no drive letters, a small character set, at most 260 characters.
/// Paths are data; nothing is ever written to disk with them.
/// </summary>
public static partial class AssetPath
{
    public const int MaxLength = 260;

    /// <summary>Returns null when valid (and sets <paramref name="normalized"/>), else a reason.</summary>
    public static string? Check(string? raw, out string normalized)
    {
        normalized = (raw ?? string.Empty).Trim().Replace('\\', '/');
        if (normalized.Length == 0)
        {
            return "enter a file path.";
        }

        if (normalized.Length > MaxLength)
        {
            return "use at most " + MaxLength + " characters.";
        }

        if (normalized.StartsWith('/') || DriveLetter().IsMatch(normalized))
        {
            return "use a relative path (no leading slash or drive letter).";
        }

        if (!Allowed().IsMatch(normalized))
        {
            return "use only letters, digits, '.', '_', '-', '@' and '/'.";
        }

        foreach (var segment in normalized.Split('/'))
        {
            if (segment.Length == 0)
            {
                return "remove the empty folder name ('//' or a trailing '/').";
            }

            if (segment is "." or "..")
            {
                return "'.' and '..' are not allowed in a path.";
            }
        }

        return null;
    }

    /// <summary>The first path (normalised) that repeats another, ignoring case; null when all differ.</summary>
    public static string? FirstDuplicate(IEnumerable<string> normalizedPaths)
    {
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        return normalizedPaths.FirstOrDefault(p => !seen.Add(p));
    }

    [GeneratedRegex("^[A-Za-z]:")]
    private static partial Regex DriveLetter();

    [GeneratedRegex(@"^[A-Za-z0-9._@\-/]+$")]
    private static partial Regex Allowed();
}
