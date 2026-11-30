using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Domain.Assets;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Dashboard;

public sealed record CountByCode(string Code, string Name, int Count);

public sealed record DashboardSummary(
    int TotalAssets,
    IReadOnlyList<CountByCode> ByType,
    IReadOnlyList<CountByCode> ByTechnology,
    IReadOnlyList<AssetDto> RecentlyAdded,
    IReadOnlyList<AssetDto> RecentlyModified,
    IReadOnlyList<AssetDto> Favorites,
    IReadOnlyList<AssetDto> FrequentlyAccessed);

/// <summary>Library overview. Anonymous callers get counts and lists of Public assets only.</summary>
public sealed class DashboardService(IAppDbContext db, IRequestContext request)
{
    public const int RecentCount = 5;

    public async Task<DashboardSummary> GetAsync(CancellationToken cancellationToken)
    {
        var owner = request.IsSignedIn();
        var userId = request.UserId;
        var assets = db.Assets.AsNoTracking().Where(a => a.IsActive && (owner || a.Visibility == AssetVisibility.Public));

        var total = await assets.CountAsync(cancellationToken);
        var byType = await db.AssetTypes.AsNoTracking().Where(t => t.IsActive)
            .OrderBy(t => t.SortOrder).ThenBy(t => t.Name)
            .Select(t => new CountByCode(t.Code, t.Name, assets.Count(a => a.AssetTypeId == t.AssetTypeId)))
            .ToListAsync(cancellationToken);
        var byTechnology = await db.Technologies.AsNoTracking().Where(t => t.IsActive)
            .OrderBy(t => t.SortOrder).ThenBy(t => t.Name)
            .Select(t => new CountByCode(t.Code, t.Name, assets.Count(a => a.TechnologyId == t.TechnologyId)))
            .ToListAsync(cancellationToken);
        var recentlyAdded = await AssetService.Project(assets.OrderByDescending(a => a.CreatedAt).ThenByDescending(a => a.AssetId).Take(RecentCount), userId)
            .ToListAsync(cancellationToken);
        var recentlyModified = await AssetService.Project(assets.Where(a => a.UpdatedAt != null)
                .OrderByDescending(a => a.UpdatedAt).ThenByDescending(a => a.AssetId).Take(RecentCount), userId)
            .ToListAsync(cancellationToken);

        // Favorites belong to the signed-in owner; visitors have none.
        var favorites = userId is { } id
            ? await AssetService.Project(assets.Where(a => a.Favorites.Any(f => f.AppUserId == id))
                    .OrderBy(a => a.Name).ThenBy(a => a.AssetId).Take(RecentCount), userId)
                .ToListAsync(cancellationToken)
            : [];
        var frequentlyAccessed = await AssetService.Project(assets.Where(a => a.ViewCount > 0)
                .OrderByDescending(a => a.ViewCount).ThenByDescending(a => a.LastViewedAt).ThenBy(a => a.AssetId).Take(RecentCount), userId)
            .ToListAsync(cancellationToken);

        return new DashboardSummary(
            total, byType, byTechnology.Where(t => t.Count > 0).ToList(), recentlyAdded, recentlyModified, favorites, frequentlyAccessed);
    }
}
