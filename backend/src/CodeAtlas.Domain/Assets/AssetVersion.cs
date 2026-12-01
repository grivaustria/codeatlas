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

    /// <summary>Set when this version was created by restoring an older one (D-41).</summary>
    public int? RestoredFromVersionId { get; set; }

    public AssetVersion? RestoredFromVersion { get; set; }

    public ICollection<AssetFile> Files { get; set; } = [];

    public ICollection<AssetDocumentation> Documentation { get; set; } = [];

    public ICollection<AssetExample> Examples { get; set; } = [];

    public ICollection<AssetDependency> Dependencies { get; set; } = [];

    public ICollection<AssetProperty> Properties { get; set; } = [];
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

/// <summary>
/// One configurable property of a component version (D-31, D-32). The schema and default are JSON data,
/// never evaluated; the configuration panel builds its controls from them.
/// </summary>
public class AssetProperty : AuditableEntity
{
    public int AssetPropertyId { get; set; }

    public int AssetVersionId { get; set; }

    public AssetVersion? AssetVersion { get; set; }

    /// <summary>The prop name: a JavaScript identifier, unique per version.</summary>
    public string Name { get; set; } = string.Empty;

    public string Label { get; set; } = string.Empty;

    /// <summary>One of <see cref="PropertyKind.All"/>.</summary>
    public string Kind { get; set; } = string.Empty;

    /// <summary>Kind-specific options (options, min/max, item kind, …) as JSON; jsonb on PostgreSQL.</summary>
    public string? SchemaJson { get; set; }

    /// <summary>The default value as JSON; jsonb on PostgreSQL.</summary>
    public string? DefaultValueJson { get; set; }

    public bool IsRequired { get; set; }

    public int SortOrder { get; set; }
}

public static class PropertyKind
{
    public const string Text = "string";
    public const string Number = "number";
    public const string Boolean = "boolean";
    public const string Select = "select";
    public const string MultiSelect = "multiselect";
    public const string Color = "color";
    public const string ObjectValue = "object";
    public const string Array = "array";

    public static readonly IReadOnlyList<string> All = [Text, Number, Boolean, Select, MultiSelect, Color, ObjectValue, Array];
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
