using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using CodeAtlas.Domain.Users;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Common.Persistence;

/// <summary>
/// The database as the use cases see it. Add a <see cref="DbSet{TEntity}"/> here for each new
/// entity; Infrastructure's <c>AppDbContext</c> implements it.
/// </summary>
public interface IAppDbContext
{
    DbSet<AppUser> AppUsers { get; }

    DbSet<RefreshToken> RefreshTokens { get; }

    DbSet<AssetType> AssetTypes { get; }

    DbSet<Technology> Technologies { get; }

    DbSet<Category> Categories { get; }

    DbSet<Asset> Assets { get; }

    DbSet<Tag> Tags { get; }

    DbSet<AssetTag> AssetTags { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}

/// <summary>
/// Reference data a feature needs in every database (lookups, default categories). Runs on
/// <c>migrate</c> and when <c>Database:SeedOnStartup</c> is on; must skip rows that already exist.
/// </summary>
public interface IDataSeeder
{
    /// <summary>Lower runs first.</summary>
    int Order { get; }

    Task SeedAsync(CancellationToken cancellationToken);
}
