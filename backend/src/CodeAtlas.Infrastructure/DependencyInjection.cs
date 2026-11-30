using CodeAtlas.Application.Common.Files;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Features.Seeding;
using CodeAtlas.Infrastructure.Persistence;
using CodeAtlas.Infrastructure.Persistence.Auditing;
using CodeAtlas.Infrastructure.Seeding;
using CodeAtlas.Infrastructure.Storage;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Npgsql;

namespace CodeAtlas.Infrastructure;

public sealed class DatabaseOptions
{
    public const string Section = "Database";
    public const string Postgres = "Postgres";
    public const string Sqlite = "Sqlite";

    /// <summary><c>Postgres</c> (default, every environment) or <c>Sqlite</c> (fast local tests).</summary>
    public string Provider { get; set; } = Postgres;

    /// <summary>Apply migrations (Postgres) or create the schema (SQLite) on startup.</summary>
    public bool MigrateOnStartup { get; set; }

    /// <summary>Run the <c>IDataSeeder</c>s and the owner bootstrap on startup.</summary>
    public bool SeedOnStartup { get; set; }
}

public static class DependencyInjection
{
    /// <summary>Set by many hosts (Neon, Render, Railway, Heroku) as a postgres:// URL.</summary>
    public const string DatabaseUrlVariable = "DATABASE_URL";

    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration, IHostEnvironment environment)
    {
        var options = configuration.GetSection(DatabaseOptions.Section).Get<DatabaseOptions>() ?? new DatabaseOptions();
        services.AddSingleton(options);

        // ConnectionStrings:App wins; otherwise DATABASE_URL. Logs default to the same database ("logs" schema).
        var app = ConnectionString(configuration.GetConnectionString("App"))
            ?? ConnectionString(configuration[DatabaseUrlVariable])
            ?? throw new InvalidOperationException("No database configured: set ConnectionStrings:App or " + DatabaseUrlVariable + ".");
        var logs = ConnectionString(configuration.GetConnectionString("Logs")) ?? app;

        services.AddDbContextFactory<LogsDbContext>(o => UseProvider(o, options.Provider, logs, LogsDbContext.Schema));
        services.AddScoped<AuditInterceptor>();
        services.AddDbContext<AppDbContext>((sp, o) =>
        {
            UseProvider(o, options.Provider, app, AppDbContext.Schema);
            o.AddInterceptors(sp.GetRequiredService<AuditInterceptor>());
        });
        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        services.AddSingleton<ISeedContentSource, SeedFolderReader>();

        services.Configure<StorageOptions>(configuration.GetSection(StorageOptions.Section));
        services.AddSingleton<IFileStorage>(sp =>
            new LocalFileStorage(sp.GetRequiredService<IOptions<StorageOptions>>(), environment.ContentRootPath));

        return services;
    }

    /// <summary>
    /// Accepts an Npgsql/SQLite connection string or a <c>postgres://user:pass@host/db?sslmode=require</c>
    /// URL and returns a connection string. Empty means "not set".
    /// </summary>
    public static string? ConnectionString(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var isUrl = value.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase)
            || value.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase);
        if (!isUrl)
        {
            return value;
        }

        var uri = new Uri(value);
        var credentials = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort || uri.Port <= 0 ? 5432 : uri.Port,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/')),
            Username = Uri.UnescapeDataString(credentials[0]),
            Password = credentials.Length > 1 ? Uri.UnescapeDataString(credentials[1]) : null,
            SslMode = SslMode.Require,
        };

        foreach (var pair in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var parts = pair.Split('=', 2);
            var key = Uri.UnescapeDataString(parts[0]).ToLowerInvariant();
            var setting = parts.Length > 1 ? Uri.UnescapeDataString(parts[1]) : string.Empty;
            if (key == "sslmode" && Enum.TryParse<SslMode>(setting.Replace("-", string.Empty, StringComparison.Ordinal), ignoreCase: true, out var sslMode))
            {
                builder.SslMode = sslMode;
            }
            else if (key == "channel_binding" && Enum.TryParse<ChannelBinding>(setting, ignoreCase: true, out var binding))
            {
                builder.ChannelBinding = binding;
            }
        }

        return builder.ConnectionString;
    }

    private static void UseProvider(DbContextOptionsBuilder builder, string provider, string connection, string schema)
    {
        if (string.Equals(provider, DatabaseOptions.Sqlite, StringComparison.OrdinalIgnoreCase))
        {
            // SQLite creates the file but not its folder (e.g. App_Data/ on a fresh clone).
            var dataSource = new SqliteConnectionStringBuilder(connection).DataSource;
            var inMemory = dataSource.Length == 0 || dataSource == ":memory:" || connection.Contains("Mode=Memory", StringComparison.OrdinalIgnoreCase);
            var folder = inMemory ? null : Path.GetDirectoryName(Path.GetFullPath(dataSource));
            if (!string.IsNullOrEmpty(folder))
            {
                Directory.CreateDirectory(folder);
            }

            builder.UseSqlite(connection);

            // SQLite has no schemas; they only matter on Postgres.
            builder.ConfigureWarnings(w => w.Ignore(SqliteEventId.SchemaConfiguredWarning));
            return;
        }

        builder.UseNpgsql(connection, npgsql =>
        {
            npgsql.MigrationsHistoryTable("__EFMigrationsHistory", schema);
            npgsql.EnableRetryOnFailure(maxRetryCount: 6, maxRetryDelay: TimeSpan.FromSeconds(10), errorCodesToAdd: null);
        });
    }
}
