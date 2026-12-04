using System.Net;
using System.Text;

namespace CodeAtlas.IntegrationTests;

/// <summary>
/// Phase 8 security review: what a deployment gets when a setting is forgotten. The shipped appsettings.json keeps
/// Swagger and server runs off; only Development turns them on.
/// </summary>
public sealed class ProductionDefaultsTests
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Without_settings_swagger_and_server_runs_are_off()
    {
        using var factory = new ApiFactory { ExecutionEnabled = null };
        var client = factory.CreateClient();

        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/swagger/v1/swagger.json", Ct)).StatusCode);
        var availability = (await (await client.GetAsync("/api/runs/availability", Ct)).ReadEnvelopeAsync()).GetProperty("data");
        Assert.False(availability.GetProperty("enabled").GetBoolean());
    }

    [Fact]
    public async Task Malformed_json_is_explained_without_internal_type_names()
    {
        using var factory = new ApiFactory();
        using var body = new StringContent("{\"userName\": 5, \"password\": \"x\"}", Encoding.UTF8, "application/json");
        var response = await factory.CreateClient().PostAsync("/api/auth/login", body, Ct);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var message = (await response.ReadEnvelopeAsync()).GetProperty("error").GetProperty("message").GetString()!;
        Assert.Contains("Invalid value.", message, StringComparison.Ordinal);
        Assert.DoesNotContain("CodeAtlas.", message, StringComparison.Ordinal);
        Assert.DoesNotContain("LineNumber", message, StringComparison.Ordinal);
    }
}
