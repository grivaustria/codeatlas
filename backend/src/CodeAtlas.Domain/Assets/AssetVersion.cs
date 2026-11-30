using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Assets;

/// <summary>
/// An immutable snapshot of an asset's files, documentation, examples and dependencies (D-05, D-13).
/// Created once, never updated: a change is a new version.
/// </summary>
public class AssetVersion : AuditableEntity
{
    public int AssetVersionId { get; set; }

    public int AssetId { get; set; }

    public Asset? Asset { get; set; }

    /// <summary>Semantic version text, e.g. <c>1.2.3</c>; unique per asset.</summary>
    public string Version { get; set; } = string.Empty;

    public int Major { get; set; }

    public int Minor { get; set; }

    public int Patch { get; set; }

    public string ChangeDescription { get; set; } = string.Empty;

    public ICollection<AssetFile> Files { get; set; } = [];

    public ICollection<AssetDocumentation> Documentation { get; set; } = [];

    public ICollection<AssetExample> Examples { get; set; } = [];

    public ICollection<AssetDependency> Dependencies { get; set; } = [];
}

/// <summary>One source file of a version. The content is untrusted code stored as data (D-06).</summary>
public class AssetFile : AuditableEntity
{
    public int AssetFileId { get; set; }

    public int AssetVersionId { get; set; }

    public AssetVersion? AssetVersion { get; set; }

    /// <summary>Relative, validated path such as <c>src/data-table.tsx</c>.</summary>
    public string Path { get; set; } = string.Empty;

    /// <summary>Editor language id, e.g. <c>typescript</c>.</summary>
    public string Language { get; set; } = string.Empty;

    public string Content { get; set; } = string.Empty;

    public int SizeBytes { get; set; }

    /// <summary>Lower-case hex SHA-256 of the UTF-8 content.</summary>
    public string Sha256 { get; set; } = string.Empty;
}

/// <summary>One Markdown section of a version's documentation.</summary>
public class AssetDocumentation : AuditableEntity
{
    public int AssetDocumentationId { get; set; }

    public int AssetVersionId { get; set; }

    public AssetVersion? AssetVersion { get; set; }

    /// <summary>One of <see cref="DocSection.All"/>.</summary>
    public string Section { get; set; } = string.Empty;

    public string Markdown { get; set; } = string.Empty;
}

/// <summary>A usage example; helpers may add input/output JSON (shown, never evaluated).</summary>
public class AssetExample : AuditableEntity
{
    public int AssetExampleId { get; set; }

    public int AssetVersionId { get; set; }

    public AssetVersion? AssetVersion { get; set; }

    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? SampleCode { get; set; }

    /// <summary>JSON text (jsonb on PostgreSQL).</summary>
    public string? InputJson { get; set; }

    /// <summary>JSON text (jsonb on PostgreSQL).</summary>
    public string? ExpectedOutputJson { get; set; }

    public int SortOrder { get; set; }
}

/// <summary>A package or another asset this version needs.</summary>
public class AssetDependency : AuditableEntity
{
    public int AssetDependencyId { get; set; }

    public int AssetVersionId { get; set; }

    public AssetVersion? AssetVersion { get; set; }

    /// <summary>One of <see cref="DependencyKind.All"/>.</summary>
    public string Kind { get; set; } = string.Empty;

    public string? PackageName { get; set; }

    public string? VersionRange { get; set; }

    public int? DependsOnAssetId { get; set; }

    public Asset? DependsOnAsset { get; set; }
}

/// <summary>Documentation sections, in display order (FR-DOC-01 plus <c>api</c> and <c>edgeCases</c>, D-14).</summary>
public static class DocSection
{
    public static readonly IReadOnlyList<string> All =
    [
        "overview", "purpose", "installation", "dependencies", "configuration", "usage", "api", "examples", "edgeCases",
        "limitations", "changelog",
    ];
}

public static class DependencyKind
{
    public const string Npm = "npm";
    public const string NuGet = "nuget";
    public const string Asset = "asset";

    public static readonly IReadOnlyList<string> All = [Npm, NuGet, Asset];
}
