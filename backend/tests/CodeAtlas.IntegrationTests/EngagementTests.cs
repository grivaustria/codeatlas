using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CodeAtlas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 2: favorites, view counts (D-12), Ctrl+K search and the dashboard additions.</summary>
public sealed class EngagementTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static string Unique(string text) => text + Guid.NewGuid().ToString("N")[..8];

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    private static async Task<JsonElement> CreateAssetAsync(HttpClient owner, string name, string visibility, string summary = "summary")
    {
        var response = await owner.PostAsJsonAsync("/api/assets", new { name, summary, typeCode = "snippet", visibility, licenseCode = TestLicense.CodeFor(visibility), copyrightHolder = TestLicense.Holder, copyrightYear = TestLicense.Year }, Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await DataAsync(response);
    }

    private static string Uid(JsonElement asset) => asset.GetProperty("uid").GetString()!;

    [Fact]
    public async Task Favorites_are_owner_only_and_idempotent()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner, Unique("Fav "), "Public");

        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClient().PutAsync($"/api/assets/{Uid(asset)}/favorite", null, Ct)).StatusCode);

        Assert.True((await DataAsync(await owner.PutAsync($"/api/assets/{Uid(asset)}/favorite", null, Ct))).GetProperty("isFavorite").GetBoolean());
        Assert.True((await DataAsync(await owner.PutAsync($"/api/assets/{Uid(asset)}/favorite", null, Ct))).GetProperty("isFavorite").GetBoolean());
        var dashboard = await DataAsync(await owner.GetAsync("/api/dashboard/summary", Ct));
        Assert.Contains(Uid(asset), dashboard.GetProperty("favorites").EnumerateArray().Select(a => a.GetProperty("uid").GetString()));

        var anonDashboard = await DataAsync(await factory.CreateClient().GetAsync("/api/dashboard/summary", Ct));
        Assert.Equal(0, anonDashboard.GetProperty("favorites").GetArrayLength());
        Assert.False((await DataAsync(await factory.CreateClient().GetAsync("/api/assets/" + Uid(asset), Ct))).GetProperty("isFavorite").GetBoolean());

        Assert.False((await DataAsync(await owner.DeleteAsync($"/api/assets/{Uid(asset)}/favorite", Ct))).GetProperty("isFavorite").GetBoolean());
        Assert.Equal(HttpStatusCode.OK, (await owner.DeleteAsync($"/api/assets/{Uid(asset)}/favorite", Ct)).StatusCode);
    }

    [Fact]
    public async Task Views_count_without_auditing_or_touching_updated_at()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner, Unique("Viewed "), "Public");
        var anon = factory.CreateClient();

        Assert.Equal(1, (await DataAsync(await anon.PostAsync($"/api/assets/{Uid(asset)}/view", null, Ct))).GetInt32());
        Assert.Equal(2, (await DataAsync(await owner.PostAsync($"/api/assets/{Uid(asset)}/view", null, Ct))).GetInt32());

        var detail = await DataAsync(await owner.GetAsync("/api/assets/" + Uid(asset), Ct));
        Assert.Equal(2, detail.GetProperty("viewCount").GetInt32());
        Assert.Equal(JsonValueKind.Null, detail.GetProperty("updatedAt").ValueKind);

        using var scope = factory.Services.CreateScope();
        var logs = await scope.ServiceProvider.GetRequiredService<IDbContextFactory<LogsDbContext>>().CreateDbContextAsync(Ct);
        var assetUid = Guid.Parse(Uid(asset));
        Assert.False(await logs.AuditLogs.AnyAsync(l => l.EntityName == "Asset" && l.EntityUid == assetUid && l.Action == "Update", Ct));

        var dashboard = await DataAsync(await anon.GetAsync("/api/dashboard/summary", Ct));
        Assert.Contains(Uid(asset), dashboard.GetProperty("frequentlyAccessed").EnumerateArray().Select(a => a.GetProperty("uid").GetString()));
    }

    [Fact]
    public async Task Visitors_cannot_count_views_of_private_assets()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner, Unique("Hidden view "), "Private");
        Assert.Equal(HttpStatusCode.NotFound, (await factory.CreateClient().PostAsync($"/api/assets/{Uid(asset)}/view", null, Ct)).StatusCode);
    }

    [Fact]
    public async Task Search_matches_names_tags_and_docs_within_visibility()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var word = Unique("zebra");
        var byName = await CreateAssetAsync(owner, word + " Picker", "Public");
        var byTag = await CreateAssetAsync(owner, Unique("Tagged "), "Public");
        var byDocs = await CreateAssetAsync(owner, Unique("Documented "), "Public");
        var hidden = await CreateAssetAsync(owner, word + " Secret", "Private");

        var tag = await DataAsync(await owner.PostAsJsonAsync("/api/tags", new { name = word }, Ct));
        await owner.PutAsJsonAsync($"/api/assets/{Uid(byTag)}/tags", new { tagUids = new[] { tag.GetProperty("uid").GetGuid() } }, Ct);
        var save = await owner.PostAsJsonAsync($"/api/assets/{Uid(byDocs)}/versions", new
        {
            bump = "patch",
            changeDescription = "Add docs",
            baseVersion = "1.0.0",
            docs = new[] { new { section = "usage", markdown = "Works well with the " + word.ToUpperInvariant() + " theme." } },
        }, Ct);
        Assert.Equal(HttpStatusCode.Created, save.StatusCode);

        var anonHits = await DataAsync(await factory.CreateClient().GetAsync("/api/search?q=" + word, Ct));
        var found = anonHits.EnumerateArray().ToDictionary(h => h.GetProperty("asset").GetProperty("uid").GetString()!, h => h.GetProperty("matchedIn").GetString());
        Assert.Equal("name", found[Uid(byName)]);
        Assert.Equal("tag", found[Uid(byTag)]);
        Assert.Equal("docs", found[Uid(byDocs)]);
        Assert.False(found.ContainsKey(Uid(hidden)));
        Assert.Equal(Uid(byName), anonHits[0].GetProperty("asset").GetProperty("uid").GetString());

        var ownerHits = await DataAsync(await owner.GetAsync("/api/search?q=" + word, Ct));
        Assert.Contains(Uid(hidden), ownerHits.EnumerateArray().Select(h => h.GetProperty("asset").GetProperty("uid").GetString()));

        Assert.Equal(0, (await DataAsync(await owner.GetAsync("/api/search?q=z", Ct))).GetArrayLength());
    }
}
