using CodeAtlas.Domain.Assets;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CodeAtlas.Infrastructure.Persistence.Configurations;

// Versions and their children are immutable once written (D-13). The example JSON columns become jsonb
// on PostgreSQL only (AppDbContext.OnModelCreating), so SQLite tests keep working (D-07).

internal sealed class AssetVersionConfiguration : IEntityTypeConfiguration<AssetVersion>
{
    public void Configure(EntityTypeBuilder<AssetVersion> builder)
    {
        builder.HasKey(e => e.AssetVersionId);
        builder.Property(e => e.Version).Code(32);
        builder.Property(e => e.ChangeDescription).Text(1000);
        builder.HasIndex(e => new { e.AssetId, e.Version }).IsUnique();
        builder.HasIndex(e => new { e.AssetId, e.Major, e.Minor, e.Patch });
        builder.HasOne(e => e.Asset).WithMany(a => a.Versions).HasForeignKey(e => e.AssetId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(e => e.RestoredFromVersion).WithMany().HasForeignKey(e => e.RestoredFromVersionId).OnDelete(DeleteBehavior.NoAction);
    }
}

internal sealed class AssetFileConfiguration : IEntityTypeConfiguration<AssetFile>
{
    public void Configure(EntityTypeBuilder<AssetFile> builder)
    {
        builder.HasKey(e => e.AssetFileId);
        builder.Property(e => e.Path).Text(260);
        builder.Property(e => e.Language).Code(32);
        builder.Property(e => e.Content).IsRequired();
        builder.Property(e => e.Sha256).Code(64).IsFixedLength();
        builder.HasIndex(e => new { e.AssetVersionId, e.Path }).IsUnique();
        builder.HasOne(e => e.AssetVersion).WithMany(v => v.Files).HasForeignKey(e => e.AssetVersionId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class AssetDocumentationConfiguration : IEntityTypeConfiguration<AssetDocumentation>
{
    public void Configure(EntityTypeBuilder<AssetDocumentation> builder)
    {
        builder.HasKey(e => e.AssetDocumentationId);
        builder.Property(e => e.Section).Code(32);
        builder.Property(e => e.Markdown).IsRequired();
        builder.HasIndex(e => new { e.AssetVersionId, e.Section }).IsUnique();
        builder.HasOne(e => e.AssetVersion).WithMany(v => v.Documentation).HasForeignKey(e => e.AssetVersionId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class AssetExampleConfiguration : IEntityTypeConfiguration<AssetExample>
{
    public void Configure(EntityTypeBuilder<AssetExample> builder)
    {
        builder.HasKey(e => e.AssetExampleId);
        builder.Property(e => e.Title).Text(120);
        builder.Property(e => e.Description).HasMaxLength(1000);
        builder.HasIndex(e => e.AssetVersionId);
        builder.HasOne(e => e.AssetVersion).WithMany(v => v.Examples).HasForeignKey(e => e.AssetVersionId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class AssetPropertyConfiguration : IEntityTypeConfiguration<AssetProperty>
{
    public void Configure(EntityTypeBuilder<AssetProperty> builder)
    {
        builder.HasKey(e => e.AssetPropertyId);
        builder.Property(e => e.Name).HasMaxLength(64).IsUnicode(false).IsRequired();
        builder.Property(e => e.Label).Text(64);
        builder.Property(e => e.Kind).Code(16);
        builder.HasIndex(e => new { e.AssetVersionId, e.Name }).IsUnique();
        builder.HasOne(e => e.AssetVersion).WithMany(v => v.Properties).HasForeignKey(e => e.AssetVersionId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class AssetDependencyConfiguration : IEntityTypeConfiguration<AssetDependency>
{
    public void Configure(EntityTypeBuilder<AssetDependency> builder)
    {
        builder.HasKey(e => e.AssetDependencyId);
        builder.Property(e => e.Kind).Code(16);
        builder.Property(e => e.PackageName).HasMaxLength(214).IsUnicode(false);
        builder.Property(e => e.VersionRange).HasMaxLength(64).IsUnicode(false);
        builder.HasIndex(e => e.AssetVersionId);
        builder.HasOne(e => e.AssetVersion).WithMany(v => v.Dependencies).HasForeignKey(e => e.AssetVersionId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(e => e.DependsOnAsset).WithMany().HasForeignKey(e => e.DependsOnAssetId).OnDelete(DeleteBehavior.Restrict);
    }
}
