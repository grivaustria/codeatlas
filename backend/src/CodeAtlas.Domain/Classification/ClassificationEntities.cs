using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Classification;

/// <summary>A kind of asset (component, helper, hook, snippet, …). Configurable data, not an enum.</summary>
public class AssetType : AuditableEntity
{
    public int AssetTypeId { get; set; }

    /// <summary>Stable lower-case code used by routes and filters, e.g. <c>component</c>.</summary>
    public string Code { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    /// <summary>lucide icon name shown in the UI.</summary>
    public string? Icon { get; set; }

    public int SortOrder { get; set; }
}

/// <summary>A language or framework classification, e.g. React, TypeScript, C#.</summary>
public class Technology : AuditableEntity
{
    public int TechnologyId { get; set; }

    public string Code { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    /// <summary>Editor language id (Monaco), e.g. <c>typescript</c>.</summary>
    public string Language { get; set; } = string.Empty;

    public int SortOrder { get; set; }
}

/// <summary>A user-defined grouping of assets; categories may nest.</summary>
public class Category : AuditableEntity
{
    public int CategoryId { get; set; }

    public int? ParentCategoryId { get; set; }

    public Category? Parent { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string? Description { get; set; }

    public int SortOrder { get; set; }
}

/// <summary>A free-form label; an asset may carry many tags (Phase 2).</summary>
public class Tag : AuditableEntity
{
    public int TagId { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>URL and filter name, unique among active tags.</summary>
    public string Slug { get; set; } = string.Empty;
}
