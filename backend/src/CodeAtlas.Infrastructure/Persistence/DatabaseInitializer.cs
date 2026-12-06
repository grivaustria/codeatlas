using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.Infrastructure.Persistence;

public static class DatabaseInitializer
{
    /// <summary>
    /// Migrate (Postgres) or create (SQLite) both schemas, then run the seeders and the owner
    /// bootstrap when enabled. <paramref name="migrateAndSeed"/> forces both: the <c>migrate</c> command.
    /// </summary>
    public static async Task InitializeAsync(IServiceProvider services, bool migrateAndSeed = false, CancellationToken cancellationToken = default)
    {
        await using var scope = services.CreateAsyncScope();
        var provider = scope.ServiceProvider;
        var options = provider.GetRequiredService<DatabaseOptions>();
        var app = provider.GetRequiredService<AppDbContext>();
        await using var logs = await provider.GetRequiredService<IDbContextFactory<LogsDbContext>>().CreateDbContextAsync(cancellationToken);

        if (options.MigrateOnStartup || migrateAndSeed)
        {
            if (app.Database.IsSqlite())
            {
                // Created once, never migrated: an older file stops startup with what to delete.
                await SqliteSchemaCheck.EnsureCurrentAsync(app, cancellationToken);
                await SqliteSchemaCheck.EnsureCurrentAsync(logs, cancellationToken);
            }
            else
            {
                await app.Database.MigrateAsync(cancellationToken);
                await logs.Database.MigrateAsync(cancellationToken);
            }
        }

        if (!options.SeedOnStartup && !migrateAndSeed)
        {
            return;
        }

        foreach (var seeder in provider.GetServices<IDataSeeder>().OrderBy(s => s.Order))
        {
            await seeder.SeedAsync(cancellationToken);
        }

        await provider.GetRequiredService<OwnerBootstrapper>().EnsureOwnerAsync(cancellationToken);
    }
}
