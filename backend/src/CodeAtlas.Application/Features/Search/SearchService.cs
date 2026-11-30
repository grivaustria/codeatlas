using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Domain.Assets;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Search;

/// <summary>Where a hit matched first: <c>name</c>, <c>summary</c>, <c>tag</c> or <c>docs</c>.</summary>
public sealed record SearchHit(AssetDto Asset, string MatchedIn);

/// <summary>
/// Ctrl+K search across names, summaries, tag names and the current version's documentation (FR-NAV-02).
/// Active assets only; anonymous callers only see Public ones (D-09).
/// </summary>
public sealed class SearchService(IAppDbContext db, IRequestContext request)
{
    public const int MinLength = 2;
    public const int MaxResults = 20;

    public async Task<IReadOnlyList<SearchHit>> SearchAsync(string? q, CancellationToken cancellationToken)
    {
        var term = (q ?? string.Empty).Trim().ToLowerInvariant();
        if (term.Length < MinLength)
        {
            return [];
        }

        var owner = request.IsSignedIn();
        var assets = db.Assets.AsNoTracking().Where(a => a.IsActive && (owner || a.Visibility == AssetVisibility.Public));

        // Rank: name, then summary, then tag, then docs; ties by name.
        var ranked = await assets
            .Select(a => new
            {
                a.AssetId,
                a.Name,
                Rank = a.Name.ToLower().Contains(term) ? 0
                    : a.Summary.ToLower().Contains(term) ? 1
                    : a.AssetTags.Any(t => t.Tag!.IsActive && t.Tag.Name.ToLower().Contains(term)) ? 2
                    : a.CurrentVersion != null && a.CurrentVersion.Documentation.Any(d => d.Markdown.ToLower().Contains(term)) ? 3
                    : 4,
            })
            .Where(x => x.Rank < 4)
            .OrderBy(x => x.Rank).ThenBy(x => x.Name).ThenBy(x => x.AssetId)
            .Take(MaxResults)
            .ToListAsync(cancellationToken);

        var ids = ranked.Select(x => x.AssetId).ToList();
        var dtos = await AssetService.Project(assets.Where(a => ids.Contains(a.AssetId)), request.UserId)
            .ToListAsync(cancellationToken);
        var uidById = await assets.Where(a => ids.Contains(a.AssetId)).ToDictionaryAsync(a => a.AssetId, a => a.Uid, cancellationToken);
        var byUid = dtos.ToDictionary(d => d.Uid);
        string[] places = ["name", "summary", "tag", "docs"];
        return ranked.Select(x => new SearchHit(byUid[uidById[x.AssetId]], places[x.Rank])).ToList();
    }
}
