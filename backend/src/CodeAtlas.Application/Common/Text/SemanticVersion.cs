using System.Globalization;
using System.Text.RegularExpressions;

namespace CodeAtlas.Application.Common.Text;

/// <summary><c>MAJOR.MINOR.PATCH</c> (no pre-release or build parts). Ordered numerically.</summary>
public sealed partial record SemanticVersion(int Major, int Minor, int Patch) : IComparable<SemanticVersion>
{
    public const string Patches = "patch";
    public const string Minors = "minor";
    public const string Majors = "major";

    public static readonly SemanticVersion Initial = new(1, 0, 0);

    public static IReadOnlyList<string> Bumps { get; } = [Patches, Minors, Majors];

    public static bool TryParse(string? text, out SemanticVersion version)
    {
        version = Initial;
        var match = Pattern().Match(text ?? string.Empty);
        if (!match.Success)
        {
            return false;
        }

        if (!int.TryParse(match.Groups[1].Value, NumberStyles.None, CultureInfo.InvariantCulture, out var major)
            || !int.TryParse(match.Groups[2].Value, NumberStyles.None, CultureInfo.InvariantCulture, out var minor)
            || !int.TryParse(match.Groups[3].Value, NumberStyles.None, CultureInfo.InvariantCulture, out var patch))
        {
            return false;
        }

        version = new SemanticVersion(major, minor, patch);
        return true;
    }

    public static SemanticVersion Parse(string text) =>
        TryParse(text, out var version) ? version : throw new FormatException("Not a semantic version: '" + text + "'.");

    /// <summary><c>patch</c> → 1.2.4, <c>minor</c> → 1.3.0, <c>major</c> → 2.0.0.</summary>
    public SemanticVersion Bump(string bump)
    {
        if (string.Equals(bump, Majors, StringComparison.OrdinalIgnoreCase))
        {
            return new SemanticVersion(Major + 1, 0, 0);
        }

        if (string.Equals(bump, Minors, StringComparison.OrdinalIgnoreCase))
        {
            return new SemanticVersion(Major, Minor + 1, 0);
        }

        if (string.Equals(bump, Patches, StringComparison.OrdinalIgnoreCase))
        {
            return this with { Patch = Patch + 1 };
        }

        throw new ArgumentException("Unknown bump '" + bump + "'. Use patch, minor or major.", nameof(bump));
    }

    public int CompareTo(SemanticVersion? other)
    {
        if (other is null)
        {
            return 1;
        }

        var major = Major.CompareTo(other.Major);
        if (major != 0)
        {
            return major;
        }

        var minor = Minor.CompareTo(other.Minor);
        return minor != 0 ? minor : Patch.CompareTo(other.Patch);
    }

    public static bool operator <(SemanticVersion left, SemanticVersion right) => left.CompareTo(right) < 0;

    public static bool operator <=(SemanticVersion left, SemanticVersion right) => left.CompareTo(right) <= 0;

    public static bool operator >(SemanticVersion left, SemanticVersion right) => left.CompareTo(right) > 0;

    public static bool operator >=(SemanticVersion left, SemanticVersion right) => left.CompareTo(right) >= 0;

    public override string ToString() =>
        string.Create(CultureInfo.InvariantCulture, $"{Major}.{Minor}.{Patch}");

    // No leading zeros, as semver requires.
    [GeneratedRegex(@"^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$")]
    private static partial Regex Pattern();
}
