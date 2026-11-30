using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using CodeAtlas.Domain.Users;
using CodeAtlas.Infrastructure.Persistence.Configurations;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Infrastructure.Persistence;

/// <summary>Application data (schema <c>app</c>). Add a DbSet here and in <see cref="IAppDbContext"/> per entity.</summary>
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IAppDbContext
{
    public const string Schema = "app";

    public DbSet<AppUser> AppUsers => Set<AppUser>();

    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    public DbSet<AssetType> AssetTypes => Set<AssetType>();

    public DbSet<Technology> Technologies => Set<Technology>();

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<Asset> Assets => Set<Asset>();

    public DbSet<Tag> Tags => Set<Tag>();

    public DbSet<AssetTag> AssetTags => Set<AssetTag>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(Schema);
        modelBuilder.ApplyConfigurationsFromAssembly(
            typeof(AppDbContext).Assembly,
            type => type != typeof(AuditLogConfiguration));

        // Table name = class name (DbSet names are plural; the ERD uses singular names).
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            entityType.SetTableName(entityType.ClrType.Name);
        }

        modelBuilder.ConfigureAuditColumns(linkToAppUser: true);
    }
}
