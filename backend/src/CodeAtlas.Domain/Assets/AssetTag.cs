using CodeAtlas.Domain.Classification;
using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Assets;

/// <summary>Assigns a tag to an asset. Own surrogate key; the (AssetId, TagId) pair is unique.</summary>
public class AssetTag : AuditableEntity
{
    public int AssetTagId { get; set; }

    public int AssetId { get; set; }

    public Asset? Asset { get; set; }

    public int TagId { get; set; }

    public Tag? Tag { get; set; }
}
