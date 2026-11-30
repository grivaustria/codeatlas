namespace CodeAtlas.Application.Common.Paging;

/// <summary>A page plus the normalized sort and the filters applied, echoed back in <c>meta</c>.</summary>
public sealed record ListResult<T>(PagedResult<T> Page, string Sort, IReadOnlyDictionary<string, string> Filters);

/// <summary>Builds the <c>meta.filters</c> map from the filters that were actually applied.</summary>
public static class Filters
{
    public static IReadOnlyDictionary<string, string> Of(params (string Key, object? Value)[] values) =>
        values.Where(v => v.Value is not null && v.Value.ToString() is { Length: > 0 })
            .ToDictionary(v => v.Key, v => Convert.ToString(v.Value, System.Globalization.CultureInfo.InvariantCulture)!.ToLowerInvariant());
}
