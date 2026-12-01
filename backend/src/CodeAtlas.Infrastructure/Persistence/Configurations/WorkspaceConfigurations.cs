using CodeAtlas.Domain.Users;
using CodeAtlas.Domain.Workspaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CodeAtlas.Infrastructure.Persistence.Configurations;

// Editor workspaces (D-20…D-23). The JSON columns become jsonb on PostgreSQL only
// (AppDbContext.OnModelCreating), so SQLite tests keep working (D-07).

internal sealed class EditorWorkspaceConfiguration : IEntityTypeConfiguration<EditorWorkspace>
{
    public void Configure(EntityTypeBuilder<EditorWorkspace> builder)
    {
        builder.HasKey(e => e.EditorWorkspaceId);
        builder.Property(e => e.Name).Text(120);
        builder.Property(e => e.Kind).Code(16);
        builder.Property(e => e.Template).HasMaxLength(32).IsUnicode(false);
        // Concurrency token: of two saves loading the same revision, only the first one updates the row (D-20).
        builder.Property(e => e.Revision).HasDefaultValue(0).IsConcurrencyToken();

        // One active asset workspace per asset.
        builder.HasIndex(e => e.AssetId).IsUnique().HasFilter("\"AssetId\" IS NOT NULL AND " + ConfigurationExtensions.ActiveOnly);
        builder.HasOne(e => e.Asset).WithMany().HasForeignKey(e => e.AssetId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(e => e.BaseVersion).WithMany().HasForeignKey(e => e.BaseVersionId).OnDelete(DeleteBehavior.NoAction);
    }
}

internal sealed class WorkspaceFileConfiguration : IEntityTypeConfiguration<WorkspaceFile>
{
    public void Configure(EntityTypeBuilder<WorkspaceFile> builder)
    {
        builder.HasKey(e => e.WorkspaceFileId);
        builder.Property(e => e.Path).Text(260);
        builder.Property(e => e.Language).Code(32);
        builder.Property(e => e.Content).IsRequired();
        builder.Property(e => e.Sha256).Code(64).IsFixedLength();
        builder.HasIndex(e => new { e.EditorWorkspaceId, e.Path }).IsUnique();
        builder.HasOne(e => e.EditorWorkspace).WithMany(w => w.Files).HasForeignKey(e => e.EditorWorkspaceId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class WorkspaceFolderConfiguration : IEntityTypeConfiguration<WorkspaceFolder>
{
    public void Configure(EntityTypeBuilder<WorkspaceFolder> builder)
    {
        builder.HasKey(e => e.WorkspaceFolderId);
        builder.Property(e => e.Path).Text(260);
        builder.HasIndex(e => new { e.EditorWorkspaceId, e.Path }).IsUnique();
        builder.HasOne(e => e.EditorWorkspace).WithMany(w => w.Folders).HasForeignKey(e => e.EditorWorkspaceId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class WorkspaceSessionConfiguration : IEntityTypeConfiguration<WorkspaceSession>
{
    public void Configure(EntityTypeBuilder<WorkspaceSession> builder)
    {
        builder.HasKey(e => e.WorkspaceSessionId);
        builder.Property(e => e.OpenTabsJson).IsRequired();
        builder.Property(e => e.ActiveFilePath).HasMaxLength(260);
        builder.HasIndex(e => new { e.EditorWorkspaceId, e.AppUserId }).IsUnique();
        builder.HasOne(e => e.EditorWorkspace).WithMany(w => w.Sessions).HasForeignKey(e => e.EditorWorkspaceId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<AppUser>().WithMany().HasForeignKey(e => e.AppUserId).OnDelete(DeleteBehavior.Cascade);
    }
}
