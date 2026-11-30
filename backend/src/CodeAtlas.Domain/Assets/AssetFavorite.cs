using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Assets;

/// <summary>A user's favorite asset. Own surrogate key; the (AssetId, AppUserId) pair is unique.</summary>
public class AssetFavorite : AuditableEntity
{
    public int AssetFavoriteId { get; set; }

    public int AssetId { get; set; }

    public Asset? Asset { get; set; }

    public int AppUserId { get; set; }
}
