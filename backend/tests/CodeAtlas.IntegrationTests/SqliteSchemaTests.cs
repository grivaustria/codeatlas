using Microsoft.Data.Sqlite;

namespace CodeAtlas.IntegrationTests;

/// <summary>
/// SQLite databases are created once (EnsureCreated) and never migrated. A file made before a schema change must stop
/// the API at startup with a message saying what to delete, instead of failing later in a seeder or a request
/// ("no such table: License").
/// </summary>
public sealed class SqliteSchemaTests : IDisposable
{
    private readonly string folder = Directory.CreateTempSubdirectory("codeatlas-sqlite-").FullName;

    private string AppFile => Path.Combine(folder, "app.db");

    private string LogsFile => Path.Combine(folder, "logs.db");

    private ApiFactory FileFactory() => new()
    {
        Settings = new Dictionary<string, string>
        {
            ["Database:Provider"] = "Sqlite",
            ["ConnectionStrings:App"] = "Data Source=" + AppFile + ";Pooling=False",
            ["ConnectionStrings:Logs"] = "Data Source=" + LogsFile + ";Pooling=False",
        },
    };

    private static void Execute(string file, string sql)
    {
        using var connection = new SqliteConnection("Data Source=" + file + ";Pooling=False");
        connection.Open();
        using var command = connection.CreateCommand();
        command.CommandText = sql;
        command.ExecuteNonQuery();
    }

    [Fact]
    public void An_existing_up_to_date_database_starts()
    {
        using (var first = FileFactory())
        {
            first.CreateClient().Dispose();
        }

        using var second = FileFactory();
        second.CreateClient().Dispose();
    }

    [Fact]
    public void A_database_missing_a_table_stops_startup_with_the_fix()
    {
        using (var first = FileFactory())
        {
            first.CreateClient().Dispose();
        }

        Execute(AppFile, "DROP TABLE \"License\";");

        using var second = FileFactory();
        var error = Assert.Throws<InvalidOperationException>(() => second.CreateClient());
        Assert.Contains("older than the current schema", error.Message, StringComparison.Ordinal);
        Assert.Contains("License", error.Message, StringComparison.Ordinal);
        Assert.Contains(AppFile, error.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void A_database_missing_a_column_stops_startup()
    {
        using (var first = FileFactory())
        {
            first.CreateClient().Dispose();
        }

        Execute(LogsFile, "ALTER TABLE \"AuditLog\" DROP COLUMN \"ChangedData\";");

        using var second = FileFactory();
        var error = Assert.Throws<InvalidOperationException>(() => second.CreateClient());
        Assert.Contains("AuditLog.ChangedData", error.Message, StringComparison.Ordinal);
        Assert.Contains(LogsFile, error.Message, StringComparison.Ordinal);
    }

    public void Dispose()
    {
        SqliteConnection.ClearAllPools();
        Directory.Delete(folder, recursive: true);
    }
}
