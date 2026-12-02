using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CodeAtlas.Infrastructure.Persistence.Configurations;

internal sealed class AssetTypeConfiguration : IEntityTypeConfiguration<AssetType>
{
    public void Configure(EntityTypeBuilder<AssetType> builder)
    {
        builder.HasKey(e => e.AssetTypeId);
        builder.Property(e => e.Code).Code(32);
        builder.Property(e => e.Name).Text(64);
        builder.Property(e => e.Description).HasMaxLength(500);
        builder.Property(e => e.Icon).HasMaxLength(64).IsUnicode(false);
        builder.HasIndex(e => e.Code).IsUnique().HasFilter(ConfigurationExtensions.ActiveOnly);
    }
}

internal sealed class TechnologyConfiguration : IEntityTypeConfiguration<Technology>
{
    public void Configure(EntityTypeBuilder<Technology> builder)
    {
        builder.HasKey(e => e.TechnologyId);
        builder.Property(e => e.Code).Code(32);
        builder.Property(e => e.Name).Text(64);
        builder.Property(e => e.Language).Code(32);
        builder.HasIndex(e => e.Code).IsUnique().HasFilter(ConfigurationExtensions.ActiveOnly);
    }
}

internal sealed class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> builder)
    {
        builder.HasKey(e => e.CategoryId);
        builder.Property(e => e.Name).Text(80);
        builder.Property(e => e.Slug).Code(80);
        builder.Property(e => e.Description).HasMaxLength(500);
        builder.HasIndex(e => e.Slug).IsUnique().HasFilter(ConfigurationExtensions.ActiveOnly);
        builder.HasOne(e => e.Parent).WithMany().HasForeignKey(e => e.ParentCategoryId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class AssetConfiguration : IEntityTypeConfiguration<Asset>
{
    public void Configure(EntityTypeBuilder<Asset> builder)
    {
        builder.HasKey(e => e.AssetId);
        builder.Property(e => e.Name).Text(120);
        builder.Property(e => e.Slug).Code(140);
        builder.Property(e => e.Summary).Text(500);
        builder.Property(e => e.Visibility).Code(16).HasDefaultValue(AssetVisibility.Private);
        builder.HasIndex(e => e.Slug).IsUnique().HasFilter(ConfigurationExtensions.ActiveOnly);
        builder.HasIndex(e => new { e.Visibility, e.IsActive });
        builder.Property(e => e.ViewCount).HasDefaultValue(0);
        builder.HasOne(e => e.AssetType).WithMany().HasForeignKey(e => e.AssetTypeId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(e => e.Category).WithMany().HasForeignKey(e => e.CategoryId).OnDelete(DeleteBehavior.SetNull);
        builder.HasOne(e => e.Technology).WithMany().HasForeignKey(e => e.TechnologyId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(e => e.CurrentVersion).WithMany().HasForeignKey(e => e.CurrentVersionId).OnDelete(DeleteBehavior.NoAction);
        builder.Property(e => e.CopyrightHolder).HasMaxLength(200);
        builder.HasOne(e => e.License).WithMany().HasForeignKey(e => e.LicenseId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class LicenseConfiguration : IEntityTypeConfiguration<License>
{
    public void Configure(EntityTypeBuilder<License> builder)
    {
        builder.HasKey(e => e.LicenseId);
        builder.Property(e => e.Code).Code(40);
        builder.Property(e => e.SpdxId).HasMaxLength(64).IsUnicode(false);
        builder.Property(e => e.Name).Text(100);
        builder.Property(e => e.Summary).Text(1000);
        builder.Property(e => e.Requirements).Text(1000);
        builder.Property(e => e.FullTextUrl).HasMaxLength(300).IsUnicode(false);
        builder.HasIndex(e => e.Code).IsUnique().HasFilter(ConfigurationExtensions.ActiveOnly);
    }
}
