using System.Linq.Expressions;
using CodeAtlas.Application.Common.Responses;

namespace CodeAtlas.Application.Common.Paging;

/// <summary>
/// Whitelist of sortable fields for one feature. Only these expressions ever reach EF, so a
/// client cannot sort by an arbitrary column; an unknown field is a 400 <c>INVALID_SORT</c>.
/// </summary>
public sealed class SortMap<T>(string defaultSort, Expression<Func<T, object?>> tieBreaker)
{
    private readonly Dictionary<string, Expression<Func<T, object?>>> fields =
        new(StringComparer.OrdinalIgnoreCase);

    public string DefaultSort { get; } = defaultSort;

    /// <summary>Appended last so paging is stable when sort keys tie.</summary>
    public Expression<Func<T, object?>> TieBreaker { get; } = tieBreaker;

    public IEnumerable<string> Fields => fields.Keys;

    public SortMap<T> Add(string field, Expression<Func<T, object?>> key)
    {
        fields[field] = key;
        return this;
    }

    /// <summary>Parses <c>"a,-b"</c>, validates every field, and returns the normalized string.</summary>
    public SortSpec<T> Parse(string? sort)
    {
        var raw = string.IsNullOrWhiteSpace(sort) ? DefaultSort : sort;
        var keys = new List<(Expression<Func<T, object?>> Key, bool Descending)>();
        var normalized = new List<string>();
        var parts = raw.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        foreach (var part in parts)
        {
            var descending = part.StartsWith('-');
            var name = part.TrimStart('-', '+');
            if (!fields.TryGetValue(name, out var key))
            {
                throw new ApiException(
                    400,
                    ErrorCodes.InvalidSort,
                    "Cannot sort by '" + name + "'. Allowed: " + string.Join(", ", fields.Keys) + ".");
            }

            keys.Add((key, descending));
            normalized.Add(descending ? "-" + name : name);
        }

        return new SortSpec<T>(keys, TieBreaker, string.Join(',', normalized));
    }
}

public sealed record SortSpec<T>(
    IReadOnlyList<(Expression<Func<T, object?>> Key, bool Descending)> Keys,
    Expression<Func<T, object?>> TieBreaker,
    string Normalized);
