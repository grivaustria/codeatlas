using System.Data.Common;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Infrastructure.Persistence;

/// <summary>
/// SQLite databases (tests and Docker-less local runs) are created with <c>EnsureCreated</c> and never migrated, so a
/// file made before a schema change silently lacks the new tables and columns. This stops startup with what to do
/// instead of failing later in a seeder or a request.
/// </summary>
internal static class SqliteSchemaCheck
{
    private const int MaxListed = 10;

    public static async Task EnsureCurrentAsync(DbContext context, CancellationToken cancellationToken)
    {
        if (await context.Database.EnsureCreatedAsync(cancellationToken))
        {
            return;
        }

        var missing = await MissingAsync(context, cancellationToken);
        if (missing.Count == 0)
        {
            return;
        }

        var file = new SqliteConnectionStringBuilder(context.Database.GetConnectionString()).DataSource;
        var listed = string.Join(", ", missing.Take(MaxListed)) + (missing.Count > MaxListed ? ", …" : string.Empty);
        throw new InvalidOperationException(
            $"The SQLite database '{file}' is older than the current schema (missing: {listed}). SQLite databases are " +
            $"created once and never migrated: stop the API, delete '{file}' and its -shm and -wal files, then start " +
            "again to recreate and reseed it. Local data in that file is lost; use Postgres to keep data across schema changes.");
    }

    private static async Task<List<string>> MissingAsync(DbContext context, CancellationToken cancellationToken)
    {
        var connection = context.Database.GetDbConnection();
        await context.Database.OpenConnectionAsync(cancellationToken);
        try
        {
            var tables = await NamesAsync(connection, "SELECT name FROM sqlite_master WHERE type = 'table'", null, cancellationToken);
            var missing = new List<string>();
            foreach (var table in context.Model.GetRelationalModel().Tables.OrderBy(t => t.Name, StringComparer.Ordinal))
            {
                if (!tables.Contains(table.Name))
                {
                    missing.Add(table.Name);
                    continue;
                }

                var columns = await NamesAsync(connection, "SELECT name FROM pragma_table_info($table)", table.Name, cancellationToken);
                missing.AddRange(table.Columns.Where(c => !columns.Contains(c.Name)).Select(c => table.Name + "." + c.Name));
            }

            return missing;
        }
        finally
        {
            await context.Database.CloseConnectionAsync();
        }
    }

    private static async Task<HashSet<string>> NamesAsync(DbConnection connection, string sql, string? table, CancellationToken cancellationToken)
    {
        await using var command = connection.CreateCommand();
        command.CommandText = sql;
        if (table is not null)
        {
            var parameter = command.CreateParameter();
            parameter.ParameterName = "$table";
            parameter.Value = table;
            command.Parameters.Add(parameter);
        }

        var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            names.Add(reader.GetString(0));
        }

        return names;
    }
}
