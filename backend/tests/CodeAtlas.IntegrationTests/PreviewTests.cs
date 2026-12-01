using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 4: the preview npm allow-list (D-28) and the workspace preview template (D-26).</summary>
public sealed class PreviewTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Url = "/api/preview-dependencies";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    private static string[] Names(JsonElement list) =>
        list.EnumerateArray().Select(d => d.GetProperty("packageName").GetString()!).ToArray();

    private static string Unique(string prefix) => prefix + Guid.NewGuid().ToString("N")[..8];

    [Fact]
    public async Task Defaults_are_seeded_per_template()
    {
        var react = await DataAsync(await factory.CreateClient().GetAsync(Url + "?template=react-ts", Ct));
        Assert.Contains("react", Names(react));
        Assert.Contains("@tailwindcss/browser", Names(react));
        Assert.Contains("lucide-react", Names(react));
        Assert.All(react.EnumerateArray(), d => Assert.Equal("react-ts", d.GetProperty("template").GetString()));

        var vanilla = await DataAsync(await factory.CreateClient().GetAsync(Url + "?template=vanilla-ts", Ct));
        // Other tests share this database and may add entries, so check the seeded ones are present.
        Assert.Subset(Names(vanilla).ToHashSet(), new HashSet<string> { "clsx", "date-fns", "zod" });
    }

    [Fact]
    public async Task Owner_manages_entries_and_visitors_only_read_active_ones()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var anon = factory.CreateClient();
        var name = Unique("pkg-");

        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.PostAsJsonAsync(Url, new { template = "react-ts", packageName = name, versionRange = "^1.0.0" }, Ct)).StatusCode);

        var created = await owner.PostAsJsonAsync(Url, new { template = "react-ts", packageName = name, versionRange = "^1.0.0" }, Ct);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var entry = await DataAsync(created);
        var uid = entry.GetProperty("uid").GetString();

        var duplicate = await owner.PostAsJsonAsync(Url, new { template = "react-ts", packageName = name, versionRange = "^2.0.0" }, Ct);
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
        var otherTemplate = await owner.PostAsJsonAsync(Url, new { template = "vanilla-ts", packageName = name, versionRange = "^2.0.0" }, Ct);
        Assert.Equal(HttpStatusCode.Created, otherTemplate.StatusCode);

        var updated = await DataAsync(await owner.PutAsJsonAsync($"{Url}/{uid}", new { template = "react-ts", packageName = name, versionRange = "~1.2.0" }, Ct));
        Assert.Equal("~1.2.0", updated.GetProperty("versionRange").GetString());

        await owner.PostAsync($"{Url}/{uid}/archive", null, Ct);
        Assert.DoesNotContain(name, Names(await DataAsync(await anon.GetAsync(Url + "?template=react-ts", Ct))));
        var ownerView = await DataAsync(await owner.GetAsync(Url + "?template=react-ts", Ct));
        Assert.Contains(ownerView.EnumerateArray(), d => d.GetProperty("packageName").GetString() == name && !d.GetProperty("isActive").GetBoolean());

        await owner.PostAsync($"{Url}/{uid}/restore", null, Ct);
        Assert.Contains(name, Names(await DataAsync(await anon.GetAsync(Url + "?template=react-ts", Ct))));
    }

    [Theory]
    [InlineData("static", "ok-name", "^1.0.0")]
    [InlineData("react-ts", "Bad Name", "^1.0.0")]
    [InlineData("react-ts", "ok-name", "not a range!")]
    public async Task Invalid_entries_are_rejected(string template, string packageName, string versionRange)
    {
        var owner = await factory.CreateOwnerClientAsync();
        var response = await owner.PostAsJsonAsync(Url, new { template, packageName, versionRange }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task The_workspace_template_is_saved_validated_and_kept_on_reset()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var created = await owner.PostAsJsonAsync("/api/assets", new { name = Unique("Previewed "), summary = "s", typeCode = "component", visibility = "Private" }, Ct);
        var assetUid = (await DataAsync(created)).GetProperty("uid").GetString();
        var workspace = await DataAsync(await owner.PostAsync($"/api/assets/{assetUid}/workspace", null, Ct));
        var uid = workspace.GetProperty("uid").GetString();
        Assert.Equal(JsonValueKind.Null, workspace.GetProperty("template").ValueKind);

        var url = $"/api/workspaces/{uid}/template";
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClient().PutAsJsonAsync(url, new { template = "static" }, Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PutAsJsonAsync(url, new { template = "angular" }, Ct)).StatusCode);

        var set = await DataAsync(await owner.PutAsJsonAsync(url, new { template = "static" }, Ct));
        Assert.Equal("static", set.GetProperty("template").GetString());
        var reset = await DataAsync(await owner.PostAsync($"/api/workspaces/{uid}/reset", null, Ct));
        Assert.Equal("static", reset.GetProperty("template").GetString());

        var cleared = await DataAsync(await owner.PutAsJsonAsync(url, new { template = (string?)null }, Ct));
        Assert.Equal(JsonValueKind.Null, cleared.GetProperty("template").ValueKind);
    }
}
