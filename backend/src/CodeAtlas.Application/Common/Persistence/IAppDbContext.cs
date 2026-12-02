using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using CodeAtlas.Domain.Execution;
using CodeAtlas.Domain.Preview;
using CodeAtlas.Domain.Users;
using CodeAtlas.Domain.Workspaces;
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

    DbSet<License> Licenses { get; }

    DbSet<Category> Categories { get; }

    DbSet<Asset> Assets { get; }

    DbSet<Tag> Tags { get; }

    DbSet<AssetTag> AssetTags { get; }

    DbSet<AssetFavorite> AssetFavorites { get; }

    DbSet<AssetVersion> AssetVersions { get; }

    DbSet<AssetFile> AssetFiles { get; }

    DbSet<AssetDocumentation> AssetDocumentation { get; }

    DbSet<AssetExample> AssetExamples { get; }

    DbSet<AssetProperty> AssetProperties { get; }

    DbSet<AssetDependency> AssetDependencies { get; }

    DbSet<EditorWorkspace> EditorWorkspaces { get; }

    DbSet<WorkspaceFile> WorkspaceFiles { get; }

    DbSet<WorkspaceFolder> WorkspaceFolders { get; }

    DbSet<WorkspaceSession> WorkspaceSessions { get; }

    DbSet<PreviewDependency> PreviewDependencies { get; }

    DbSet<ExecutionJob> ExecutionJobs { get; }

    DbSet<ExecutionResult> ExecutionResults { get; }

    /// <summary>Runs <paramref name="work"/> (which may call SaveChanges several times) in one transaction.</summary>
    Task ExecuteInTransactionAsync(Func<CancellationToken, Task> work, CancellationToken cancellationToken = default);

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
