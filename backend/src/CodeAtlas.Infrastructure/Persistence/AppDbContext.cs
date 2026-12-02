using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using CodeAtlas.Domain.Execution;
using CodeAtlas.Domain.Preview;
using CodeAtlas.Domain.Users;
using CodeAtlas.Domain.Workspaces;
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

    public DbSet<License> Licenses => Set<License>();

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<Asset> Assets => Set<Asset>();

    public DbSet<Tag> Tags => Set<Tag>();

    public DbSet<AssetTag> AssetTags => Set<AssetTag>();

    public DbSet<AssetFavorite> AssetFavorites => Set<AssetFavorite>();

    public DbSet<AssetVersion> AssetVersions => Set<AssetVersion>();

    public DbSet<AssetFile> AssetFiles => Set<AssetFile>();

    public DbSet<AssetDocumentation> AssetDocumentation => Set<AssetDocumentation>();

    public DbSet<AssetExample> AssetExamples => Set<AssetExample>();

    public DbSet<AssetProperty> AssetProperties => Set<AssetProperty>();

    public DbSet<AssetDependency> AssetDependencies => Set<AssetDependency>();

    public DbSet<EditorWorkspace> EditorWorkspaces => Set<EditorWorkspace>();

    public DbSet<WorkspaceFile> WorkspaceFiles => Set<WorkspaceFile>();

    public DbSet<WorkspaceFolder> WorkspaceFolders => Set<WorkspaceFolder>();

    public DbSet<WorkspaceSession> WorkspaceSessions => Set<WorkspaceSession>();

    public DbSet<PreviewDependency> PreviewDependencies => Set<PreviewDependency>();

    public DbSet<ExecutionJob> ExecutionJobs => Set<ExecutionJob>();

    public DbSet<ExecutionResult> ExecutionResults => Set<ExecutionResult>();

    public async Task ExecuteInTransactionAsync(Func<CancellationToken, Task> work, CancellationToken cancellationToken = default)
    {
        // Inside an outer unit (an import registering several assets) the work joins it: all or nothing.
        if (Database.CurrentTransaction is not null)
        {
            await work(cancellationToken);
            return;
        }

        // Through the execution strategy so a retrying provider can replay the whole unit.
        var strategy = Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = await Database.BeginTransactionAsync(cancellationToken);
            await work(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        });
    }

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

        // jsonb only where the shape is dynamic, and only on PostgreSQL so SQLite tests still run (D-07).
        if (Database.IsNpgsql())
        {
            modelBuilder.Entity<AssetExample>(e =>
            {
                e.Property(x => x.InputJson).HasColumnType("jsonb");
                e.Property(x => x.ExpectedOutputJson).HasColumnType("jsonb");
            });
            modelBuilder.Entity<AssetProperty>(e =>
            {
                e.Property(x => x.SchemaJson).HasColumnType("jsonb");
                e.Property(x => x.DefaultValueJson).HasColumnType("jsonb");
            });
            modelBuilder.Entity<EditorWorkspace>().Property(x => x.SettingsJson).HasColumnType("jsonb");
            modelBuilder.Entity<WorkspaceSession>(e =>
            {
                e.Property(x => x.OpenTabsJson).HasColumnType("jsonb");
                e.Property(x => x.LayoutJson).HasColumnType("jsonb");
            });
            modelBuilder.Entity<ExecutionResult>().Property(x => x.TestsJson).HasColumnType("jsonb");
        }
    }
}
