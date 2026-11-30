using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Common.Paging;

public static class QueryableExtensions
{
    public static IQueryable<T> ApplySort<T>(this IQueryable<T> query, SortSpec<T> spec)
    {
        IOrderedQueryable<T>? ordered = null;
        foreach (var (key, descending) in spec.Keys)
        {
            ordered = (ordered, descending) switch
            {
                (null, false) => query.OrderBy(key),
                (null, true) => query.OrderByDescending(key),
                (_, false) => ordered.ThenBy(key),
                (_, true) => ordered.ThenByDescending(key),
            };
        }

        return ordered is null ? query.OrderBy(spec.TieBreaker) : ordered.ThenBy(spec.TieBreaker);
    }

    /// <summary>One <c>COUNT</c> plus one page query: paging always happens in the database.</summary>
    public static async Task<PagedResult<T>> ToPagedAsync<T>(
        this IQueryable<T> query,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        var total = await query.CountAsync(cancellationToken);
        var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(cancellationToken);
        return new PagedResult<T>(items, page, pageSize, total);
    }
}
