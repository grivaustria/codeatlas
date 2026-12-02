using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Classification;

/// <summary>
/// A licence an asset can be published under (legal programme Phase 3). Reference data: a new licence is a new
/// row, not a code or schema change.
/// </summary>
public class License : AuditableEntity
{
    public const string AllRightsReserved = "all-rights-reserved";

    public int LicenseId { get; set; }

    /// <summary>Stable lower-case code, e.g. <c>mit</c>, <c>all-rights-reserved</c>.</summary>
    public string Code { get; set; } = string.Empty;

    /// <summary>SPDX identifier, e.g. <c>MIT</c>; null when no licence is granted (all rights reserved).</summary>
    public string? SpdxId { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>Plain-language summary for visitors; the full text governs.</summary>
    public string Summary { get; set; } = string.Empty;

    /// <summary>What someone reusing the asset must do (notices, attribution, source).</summary>
    public string Requirements { get; set; } = string.Empty;

    /// <summary>The licence steward's official full text; null for all rights reserved.</summary>
    public string? FullTextUrl { get; set; }

    public int SortOrder { get; set; }
}
