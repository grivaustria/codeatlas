namespace CodeAtlas.Application.Common.Paging;

/// <summary>
/// The query contract shared by every collection GET: <c>page</c>, <c>pageSize</c>, <c>sort</c>,
/// <c>search</c> and <c>isActive</c>. Features add typed filters by deriving from this class.
/// Query-string names are camelCase (see <c>CamelCaseQueryBindingMetadataProvider</c>).
/// </summary>
public class PagedQuery
{
    public const int DefaultPageSize = 20;
    public const int MaxPageSize = 100;

    public int? Page { get; set; }

    public int? PageSize { get; set; }

    /// <summary>Comma-separated fields; a leading <c>-</c> sorts descending.</summary>
    public string? Sort { get; set; }

    /// <summary>Free text matched against the feature's text columns.</summary>
    public string? Search { get; set; }

    /// <summary>Lower-cased <see cref="Search"/>; compared against <c>column.ToLower()</c> so search ignores case whatever the collation.</summary>
    public string SearchLower => (Search ?? string.Empty).Trim().ToLowerInvariant();

    /// <summary>Signed-in callers only. Anonymous reads always see active rows.</summary>
    public bool? IsActive { get; set; }

    public int EffectivePage => Math.Max(1, Page ?? 1);

    public int EffectivePageSize => Math.Clamp(PageSize ?? DefaultPageSize, 1, MaxPageSize);
}
