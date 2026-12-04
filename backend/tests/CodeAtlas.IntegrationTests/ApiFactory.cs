using System.Globalization;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Npgsql;

namespace CodeAtlas.IntegrationTests;

/// <summary>
/// Hosts the real API with seeding and the owner account. One instance per test class. Uses
/// in-memory SQLite by default; when <c>TEST_POSTGRES</c> holds a server connection string (CI does
/// this), each instance gets its own Postgres database built from the real migrations, then dropped.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string OwnerUser = "owner";
    public const string OwnerPassword = "test-pass-1234";

    private static readonly string? PostgresServer = Environment.GetEnvironmentVariable("TEST_POSTGRES");
    private readonly string id = Guid.NewGuid().ToString("N");

    private SqliteConnection? appKeepAlive;
    private SqliteConnection? logsKeepAlive;

    public int AuthPermitsPerMinute { get; init; } = 1000;

    /// <summary>Sets <c>RateLimiting:PublicPermitsPerMinute</c> (anonymous search, compare, export, npm package).</summary>
    public int PublicPermitsPerMinute { get; init; } = 1000;

    /// <summary>Any further settings for one test.</summary>
    public IReadOnlyDictionary<string, string> Settings { get; init; } = new Dictionary<string, string>();

    /// <summary>Sets <c>Execution:Enabled</c> (D-58); null leaves the shipped <c>appsettings.json</c> default.</summary>
    public bool? ExecutionEnabled { get; init; } = true;

    /// <summary>Sets <c>Seed:ContentPath</c> so the content seeder imports this folder on startup.</summary>
    public string? SeedContentPath { get; init; }

    private string AppConnection => "Data Source=app-" + id + ";Mode=Memory;Cache=Shared";

    private string LogsConnection => "Data Source=logs-" + id + ";Mode=Memory;Cache=Shared";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        if (PostgresServer is { Length: > 0 })
        {
            builder.UseSetting("ConnectionStrings:App", TestDatabase());
            builder.UseSetting("ConnectionStrings:Logs", string.Empty);
            builder.UseSetting("Database:Provider", "Postgres");
        }
        else
        {
            // Shared in-memory databases live while one connection stays open.
            appKeepAlive = new SqliteConnection(AppConnection);
            appKeepAlive.Open();
            logsKeepAlive = new SqliteConnection(LogsConnection);
            logsKeepAlive.Open();
            builder.UseSetting("ConnectionStrings:App", AppConnection);
            builder.UseSetting("ConnectionStrings:Logs", LogsConnection);
            builder.UseSetting("Database:Provider", "Sqlite");
        }

        builder.UseSetting("Database:MigrateOnStartup", "true");
        builder.UseSetting("Database:SeedOnStartup", "true");
        builder.UseSetting("Jwt:SigningKey", "test-signing-key-that-is-long-enough-for-hs256");
        builder.UseSetting("Owner:UserName", OwnerUser);
        builder.UseSetting("Owner:Email", "owner@example.test");
        builder.UseSetting("Owner:Password", OwnerPassword);
        builder.UseSetting("RateLimiting:AuthPermitsPerMinute", AuthPermitsPerMinute.ToString(CultureInfo.InvariantCulture));
        builder.UseSetting("RateLimiting:PublicPermitsPerMinute", PublicPermitsPerMinute.ToString(CultureInfo.InvariantCulture));
        builder.UseSetting("Serilog:MinimumLevel:Default", "Warning");
        foreach (var (key, value) in Settings)
        {
            builder.UseSetting(key, value);
        }

        if (ExecutionEnabled is { } executionEnabled)
        {
            builder.UseSetting("Execution:Enabled", executionEnabled ? "true" : "false");
        }
        if (SeedContentPath is not null)
        {
            builder.UseSetting("Seed:ContentPath", SeedContentPath);
        }
    }

    private string TestDatabase() =>
        new NpgsqlConnectionStringBuilder(PostgresServer) { Database = "app_test_" + id }.ConnectionString;

    public async Task<HttpClient> CreateOwnerClientAsync(string userAgent = "CodeAtlasTests/1.0")
    {
        var client = CreateClient();
        client.DefaultRequestHeaders.UserAgent.ParseAdd(userAgent);
        var tokens = await LoginAsync(client);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", tokens.GetProperty("accessToken").GetString());
        return client;
    }

    public static async Task<JsonElement> LoginAsync(HttpClient client, string password = OwnerPassword)
    {
        var response = await client.PostAsJsonAsync("/api/auth/login", new { userName = OwnerUser, password });
        response.EnsureSuccessStatusCode();
        return (await response.ReadEnvelopeAsync()).GetProperty("data");
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (!disposing)
        {
            return;
        }

        appKeepAlive?.Dispose();
        logsKeepAlive?.Dispose();
        if (PostgresServer is { Length: > 0 })
        {
            NpgsqlConnection.ClearAllPools();
            using var connection = new NpgsqlConnection(PostgresServer);
            connection.Open();
            using var drop = new NpgsqlCommand("DROP DATABASE IF EXISTS \"app_test_" + id + "\" WITH (FORCE)", connection);
            drop.ExecuteNonQuery();
        }
    }
}

public static class HttpExtensions
{
    public static async Task<JsonElement> ReadEnvelopeAsync(this HttpResponseMessage response)
    {
        var json = await response.Content.ReadAsStringAsync();
        return JsonDocument.Parse(json).RootElement.Clone();
    }

    public static string ErrorType(this JsonElement envelope) => envelope.GetProperty("error").GetProperty("type").GetString()!;
}
