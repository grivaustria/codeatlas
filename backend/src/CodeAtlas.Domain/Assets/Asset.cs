using CodeAtlas.Domain.Classification;
using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Assets;

/// <summary>Who may read an asset.</summary>
public static class AssetVisibility
{
    /// <summary>Only the owner.</summary>
    public const string Private = "Private";

    /// <summary>Anyone, including anonymous visitors.</summary>
    public const string Public = "Public";

    public static readonly IReadOnlyList<string> All = [Private, Public];
}

/// <summary>A registered reusable item. Files, docs and versions hang off it from Phase 2.</summary>
public class Asset : AuditableEntity
{
    public int AssetId { get; set; }

    public int AssetTypeId { get; set; }

    public AssetType? AssetType { get; set; }

    public int? CategoryId { get; set; }

    public Category? Category { get; set; }

    public int? TechnologyId { get; set; }

    public Technology? Technology { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>URL name, unique among active assets.</summary>
    public string Slug { get; set; } = string.Empty;

    public string Summary { get; set; } = string.Empty;

    public string Visibility { get; set; } = AssetVisibility.Private;

    /// <summary>The licence the owner chose; null = not yet confirmed (shown as all rights reserved). Required for Public.</summary>
    public int? LicenseId { get; set; }

    public License? License { get; set; }

    /// <summary>Who holds the copyright, shown in the notice; required for Public.</summary>
    public string? CopyrightHolder { get; set; }

    /// <summary>Year in the copyright notice; required for Public.</summary>
    public int? CopyrightYear { get; set; }

    /// <summary>The latest version (D-13); null only for assets registered before Phase 2.</summary>
    public int? CurrentVersionId { get; set; }

    public AssetVersion? CurrentVersion { get; set; }

    /// <summary>Detail-page visits (D-12); updated directly, not audited.</summary>
    public int ViewCount { get; set; }

    public DateTime? LastViewedAt { get; set; }

    public ICollection<AssetTag> AssetTags { get; set; } = [];

    public ICollection<AssetFavorite> Favorites { get; set; } = [];

    public ICollection<AssetVersion> Versions { get; set; } = [];
}
