using CodeAtlas.Infrastructure;

namespace CodeAtlas.UnitTests;

public sealed class ConnectionStringTests
{
    [Fact]
    public void A_postgres_url_becomes_a_connection_string()
    {
        var result = DependencyInjection.ConnectionString("postgres://user:p%40ss@example.test:6543/appdb?sslmode=disable");
        Assert.Contains("Host=example.test", result, StringComparison.Ordinal);
        Assert.Contains("Port=6543", result, StringComparison.Ordinal);
        Assert.Contains("Database=appdb", result, StringComparison.Ordinal);
        Assert.Contains("Password=p@ss", result, StringComparison.Ordinal);
        Assert.Contains("SSL Mode=Disable", result, StringComparison.Ordinal);
    }

    [Fact]
    public void A_plain_connection_string_is_kept()
    {
        Assert.Equal("Data Source=x.db", DependencyInjection.ConnectionString("Data Source=x.db"));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("  ")]
    public void Empty_means_not_set(string? value)
    {
        Assert.Null(DependencyInjection.ConnectionString(value));
    }
}
