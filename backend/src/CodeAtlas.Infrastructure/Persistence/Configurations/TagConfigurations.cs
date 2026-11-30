using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CodeAtlas.Infrastructure.Persistence.Configurations;

internal sealed class TagConfiguration : IEntityTypeConfiguration<Tag>
{
    public void Configure(EntityTypeBuilder<Tag> builder)
    {
        builder.HasKey(e => e.TagId);
        builder.Property(e => e.Name).Text(50);
        builder.Property(e => e.Slug).Code(50);
        builder.HasIndex(e => e.Slug).IsUnique().HasFilter(ConfigurationExtensions.ActiveOnly);
    }
}

internal sealed class AssetTagConfiguration : IEntityTypeConfiguration<AssetTag>
{
    public void Configure(EntityTypeBuilder<AssetTag> builder)
    {
        builder.HasKey(e => e.AssetTagId);
        builder.HasIndex(e => new { e.AssetId, e.TagId }).IsUnique();
        builder.HasIndex(e => e.TagId);
        builder.HasOne(e => e.Asset).WithMany(a => a.AssetTags).HasForeignKey(e => e.AssetId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(e => e.Tag).WithMany().HasForeignKey(e => e.TagId).OnDelete(DeleteBehavior.Restrict);
    }
}
