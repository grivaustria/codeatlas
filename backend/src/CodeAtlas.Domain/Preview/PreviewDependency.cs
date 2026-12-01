using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Preview;

/// <summary>
/// One npm package a preview template may use (D-28). Previews only get packages on their template's
/// active list; the bundler resolves them inside its sandbox, never in the app.
/// </summary>
public class PreviewDependency : AuditableEntity
{
    public int PreviewDependencyId { get; set; }

    /// <summary><see cref="PreviewTemplate"/>.</summary>
    public string Template { get; set; } = PreviewTemplate.ReactTs;

    public string PackageName { get; set; } = string.Empty;

    public string VersionRange { get; set; } = string.Empty;
}

/// <summary>Preview templates (D-26). Only the npm-based ones have an allow-list.</summary>
public static class PreviewTemplate
{
    public const string ReactTs = "react-ts";
    public const string VanillaTs = "vanilla-ts";
    public const string Static = "static";

    public static readonly IReadOnlyList<string> All = [ReactTs, VanillaTs, Static];

    public static readonly IReadOnlyList<string> WithPackages = [ReactTs, VanillaTs];
}
