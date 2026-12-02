using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CodeAtlas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.IntegrationTests;

/// <summary>Legal programme Phase 3: licences as reference data and the server-side publish gate.</summary>
public sealed class LicensingTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static string Unique(string prefix) => prefix + " " + Guid.NewGuid().ToString("N")[..8];

    private static object Body(string name, string visibility, string? license = null, string? holder = null, int? year = null) =>
        new { name, summary = "summary", typeCode = "helper", visibility, licenseCode = license, copyrightHolder = holder, copyrightYear = year };

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    [Fact]
    public async Task Licences_are_readable_anonymously_with_the_built_in_set()
    {
        var response = await factory.CreateClient().GetAsync("/api/licenses", Ct);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var licences = (await DataAsync(response)).EnumerateArray().ToList();
        Assert.Equal(["all-rights-reserved", "mit", "apache-2.0", "gpl-3.0-or-later"], licences.Select(l => l.GetProperty("code").GetString()));
        var reserved = licences[0];
        Assert.Equal(JsonValueKind.Null, reserved.GetProperty("spdxId").ValueKind);
        Assert.Equal(JsonValueKind.Null, reserved.GetProperty("fullTextUrl").ValueKind);
        Assert.Equal("MIT", licences[1].GetProperty("spdxId").GetString());
        Assert.StartsWith("https://", licences[1].GetProperty("fullTextUrl").GetString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_private_asset_needs_no_licence_and_none_is_assigned()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var response = await owner.PostAsJsonAsync("/api/assets", Body(Unique("Unlicensed"), "Private"), Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var asset = await DataAsync(response);
        Assert.Equal(JsonValueKind.Null, asset.GetProperty("license").ValueKind);
        Assert.Equal(JsonValueKind.Null, asset.GetProperty("copyrightHolder").ValueKind);
    }

    [Theory]
    [InlineData(null, "Holder", 2026)]
    [InlineData("mit", null, 2026)]
    [InlineData("mit", "Holder", null)]
    [InlineData("mit", "   ", 2026)]
    public async Task A_public_asset_without_a_complete_licence_and_notice_is_refused(string? license, string? holder, int? year)
    {
        var owner = await factory.CreateOwnerClientAsync();
        var response = await owner.PostAsJsonAsync("/api/assets", Body(Unique("Gate"), "Public", license, holder, year), Ct);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var envelope = await response.ReadEnvelopeAsync();
        Assert.Equal("VALIDATION_ERROR", envelope.ErrorType());
        Assert.Contains("Public asset needs a licence", envelope.GetProperty("error").GetProperty("message").GetString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Making_a_private_asset_public_without_a_licence_is_refused_and_it_stays_private()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var name = Unique("Promote");
        var created = await DataAsync(await owner.PostAsJsonAsync("/api/assets", Body(name, "Private"), Ct));
        var uid = created.GetProperty("uid").GetString();

        var refused = await owner.PutAsJsonAsync($"/api/assets/{uid}", Body(name, "Public"), Ct);
        Assert.Equal(HttpStatusCode.BadRequest, refused.StatusCode);
        var after = await DataAsync(await owner.GetAsync($"/api/assets/{uid}", Ct));
        Assert.Equal("Private", after.GetProperty("visibility").GetString());

        var allowed = await owner.PutAsJsonAsync($"/api/assets/{uid}", Body(name, "Public", "all-rights-reserved", "Owner", 2025), Ct);
        Assert.Equal(HttpStatusCode.OK, allowed.StatusCode);
    }

    [Fact]
    public async Task A_public_asset_shows_its_licence_and_notice_to_visitors()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var created = await DataAsync(await owner.PostAsJsonAsync("/api/assets", Body(Unique("Licensed"), "Public", "mit", "  Example Holder  ", 2024), Ct));

        var visitor = await DataAsync(await factory.CreateClient().GetAsync($"/api/assets/{created.GetProperty("slug").GetString()}", Ct));
        var license = visitor.GetProperty("license");
        Assert.Equal("mit", license.GetProperty("code").GetString());
        Assert.Equal("MIT License", license.GetProperty("name").GetString());
        Assert.False(string.IsNullOrWhiteSpace(license.GetProperty("requirements").GetString()));
        Assert.Equal("Example Holder", visitor.GetProperty("copyrightHolder").GetString());
        Assert.Equal(2024, visitor.GetProperty("copyrightYear").GetInt32());
    }

    [Fact]
    public async Task An_unknown_licence_or_a_future_year_is_refused()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var unknown = await owner.PostAsJsonAsync("/api/assets", Body(Unique("Unknown"), "Public", "wtfpl", "Holder", 2024), Ct);
        Assert.Equal(HttpStatusCode.BadRequest, unknown.StatusCode);
        Assert.Contains("LicenseCode", (await unknown.ReadEnvelopeAsync()).GetProperty("error").GetProperty("message").GetString(), StringComparison.Ordinal);

        var future = await owner.PostAsJsonAsync("/api/assets", Body(Unique("Future"), "Public", "mit", "Holder", DateTime.UtcNow.Year + 2), Ct);
        Assert.Equal(HttpStatusCode.BadRequest, future.StatusCode);
        Assert.Contains("CopyrightYear", (await future.ReadEnvelopeAsync()).GetProperty("error").GetProperty("message").GetString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task An_asset_keeps_a_licence_that_was_deactivated_after_it_was_chosen()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var name = Unique("Deactivated");
        var created = await owner.PostAsJsonAsync("/api/assets", Body(name, "Public", "gpl-3.0-or-later", "Holder", 2024), Ct);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var uid = (await DataAsync(created)).GetProperty("uid").GetGuid();

        await SetActiveAsync("gpl-3.0-or-later", false);
        try
        {
            var kept = await owner.PutAsJsonAsync("/api/assets/" + uid, Body(name + " edited", "Public", "gpl-3.0-or-later", "Holder", 2024), Ct);
            Assert.Equal(HttpStatusCode.OK, kept.StatusCode);

            var other = await owner.PostAsJsonAsync("/api/assets", Body(Unique("New"), "Public", "gpl-3.0-or-later", "Holder", 2024), Ct);
            Assert.Equal(HttpStatusCode.BadRequest, other.StatusCode);
        }
        finally
        {
            await SetActiveAsync("gpl-3.0-or-later", true);
        }
    }

    private async Task SetActiveAsync(string code, bool active)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Licenses.Where(l => l.Code == code).ExecuteUpdateAsync(s => s.SetProperty(l => l.IsActive, active), Ct);
    }

    [Theory]
    [InlineData("Owner\nPermission is NOT granted")]
    [InlineData("Own\rer")]
    [InlineData("Owner\u202E")]
    [InlineData("Own\u2028er")]
    public async Task A_holder_with_line_breaks_or_hidden_characters_is_refused(string holder)
    {
        var owner = await factory.CreateOwnerClientAsync();
        var response = await owner.PostAsJsonAsync("/api/assets", Body(Unique("Hidden"), "Public", "mit", holder, 2024), Ct);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("CopyrightHolder", (await response.ReadEnvelopeAsync()).GetProperty("error").GetProperty("message").GetString(), StringComparison.Ordinal);
    }
}
