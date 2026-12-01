using System.Text.RegularExpressions;

namespace CodeAtlas.Application.Common.Text;

/// <summary>Package name and version-range rules shared by version dependencies and the preview allow-list.</summary>
public static partial class PackageRules
{
    public static bool IsNpmName(string name) => NpmName().IsMatch(name);

    public static bool IsNuGetName(string name) => NuGetName().IsMatch(name);

    public static bool IsVersionRange(string range) => VersionRange().IsMatch(range);

    // npm's rules: lower case, optional scope, at most 214 characters.
    [GeneratedRegex(@"^(?=.{1,214}$)(@[a-z0-9-~][a-z0-9-._~]*/)?[a-z0-9-~][a-z0-9-._~]*$")]
    private static partial Regex NpmName();

    [GeneratedRegex(@"^[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}$")]
    private static partial Regex NuGetName();

    [GeneratedRegex(@"^[0-9A-Za-z.^~<>=*|\-+ \[\](),]{1,64}$")]
    private static partial Regex VersionRange();
}
