using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CodeAtlas.Infrastructure.Persistence.Configurations;

internal sealed class AssetFavoriteConfiguration : IEntityTypeConfiguration<AssetFavorite>
{
    public void Configure(EntityTypeBuilder<AssetFavorite> builder)
    {
        builder.HasKey(e => e.AssetFavoriteId);
        builder.HasIndex(e => new { e.AssetId, e.AppUserId }).IsUnique();
        builder.HasOne(e => e.Asset).WithMany(a => a.Favorites).HasForeignKey(e => e.AssetId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<AppUser>().WithMany().HasForeignKey(e => e.AppUserId).OnDelete(DeleteBehavior.Cascade);
    }
}
