using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 2 tags: CRUD, archive, assignment, filtering and anonymous visibility (D-16).</summary>
public sealed class TagTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static string Unique(string text) => text + " " + Guid.NewGuid().ToString("N")[..6];

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    private static async Task<JsonElement> CreateTagAsync(HttpClient owner, string name)
    {
        var response = await owner.PostAsJsonAsync("/api/tags", new { name }, Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await DataAsync(response);
    }

    private static async Task<JsonElement> CreateAssetAsync(HttpClient owner, string name, string visibility)
    {
        var response = await owner.PostAsJsonAsync("/api/assets", new { name, summary = "summary", typeCode = "helper", visibility, licenseCode = TestLicense.CodeFor(visibility), copyrightHolder = TestLicense.Holder, copyrightYear = TestLicense.Year }, Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await DataAsync(response);
    }

    private static Task<HttpResponseMessage> SetTagsAsync(HttpClient owner, JsonElement asset, params JsonElement[] tags) =>
        owner.PutAsJsonAsync("/api/assets/" + asset.GetProperty("uid").GetString() + "/tags", new { tagUids = tags.Select(t => t.GetProperty("uid").GetGuid()).ToArray() }, Ct);

    [Theory]
    [InlineData("POST", "/api/tags")]
    [InlineData("PUT", "/api/tags/00000000-0000-0000-0000-000000000001")]
    [InlineData("POST", "/api/tags/00000000-0000-0000-0000-000000000001/archive")]
    [InlineData("PUT", "/api/assets/00000000-0000-0000-0000-000000000001/tags")]
    public async Task Tag_writes_require_the_owner(string method, string path)
    {
        var request = new HttpRequestMessage(new HttpMethod(method), path) { Content = JsonContent.Create(new { name = "x" }) };
        var response = await factory.CreateClient().SendAsync(request, Ct);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Tags_are_created_renamed_archived_and_restored()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var tag = await CreateTagAsync(owner, "Data Grid");
        Assert.StartsWith("data-grid", tag.GetProperty("slug").GetString(), StringComparison.Ordinal);
        var uid = tag.GetProperty("uid").GetString();

        var renamed = await DataAsync(await owner.PutAsJsonAsync("/api/tags/" + uid, new { name = "Tables And Grids" }, Ct));
        Assert.Equal("Tables And Grids", renamed.GetProperty("name").GetString());
        Assert.StartsWith("tables-and-grids", renamed.GetProperty("slug").GetString(), StringComparison.Ordinal);

        var empty = await owner.PostAsJsonAsync("/api/tags", new { name = "" }, Ct);
        Assert.Equal("VALIDATION_ERROR", (await empty.ReadEnvelopeAsync()).ErrorType());

        Assert.False((await DataAsync(await owner.PostAsync($"/api/tags/{uid}/archive", null, Ct))).GetProperty("isActive").GetBoolean());
        var archived = await DataAsync(await owner.GetAsync("/api/tags?isActive=false&pageSize=100", Ct));
        Assert.Contains(uid, archived.EnumerateArray().Select(t => t.GetProperty("uid").GetString()));
        Assert.True((await DataAsync(await owner.PostAsync($"/api/tags/{uid}/restore", null, Ct))).GetProperty("isActive").GetBoolean());
    }

    [Fact]
    public async Task Assets_carry_tags_and_filter_by_all_given_tags()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var forms = await CreateTagAsync(owner, Unique("forms"));
        var dates = await CreateTagAsync(owner, Unique("dates"));
        var both = await CreateAssetAsync(owner, Unique("Date Field"), "Private");
        var one = await CreateAssetAsync(owner, Unique("Text Field"), "Private");

        var tagged = await DataAsync(await SetTagsAsync(owner, both, forms, dates));
        Assert.Equal(2, tagged.GetProperty("tags").GetArrayLength());
        await SetTagsAsync(owner, one, forms);

        var formsSlug = forms.GetProperty("slug").GetString();
        var datesSlug = dates.GetProperty("slug").GetString();
        var byForms = await DataAsync(await owner.GetAsync($"/api/assets?tag={formsSlug}&pageSize=100", Ct));
        Assert.Equal(2, byForms.GetArrayLength());
        var byBoth = await DataAsync(await owner.GetAsync($"/api/assets?tag={formsSlug},{datesSlug}&pageSize=100", Ct));
        Assert.Equal(both.GetProperty("uid").GetString(), Assert.Single(byBoth.EnumerateArray()).GetProperty("uid").GetString());

        var bySearch = await DataAsync(await owner.GetAsync("/api/assets?search=" + dates.GetProperty("name").GetString() + "&pageSize=100", Ct));
        Assert.Single(bySearch.EnumerateArray());

        // Setting a smaller set removes the rest.
        var cleared = await DataAsync(await SetTagsAsync(owner, both));
        Assert.Equal(0, cleared.GetProperty("tags").GetArrayLength());
        var count = await DataAsync(await owner.GetAsync("/api/tags/" + dates.GetProperty("uid").GetString(), Ct));
        Assert.Equal(0, count.GetProperty("assetCount").GetInt32());
    }

    [Fact]
    public async Task Archived_tags_cannot_be_assigned_and_are_hidden_from_assets()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var tag = await CreateTagAsync(owner, Unique("legacy"));
        var asset = await CreateAssetAsync(owner, Unique("Old Helper"), "Private");
        await SetTagsAsync(owner, asset, tag);
        await owner.PostAsync("/api/tags/" + tag.GetProperty("uid").GetString() + "/archive", null, Ct);

        var detail = await DataAsync(await owner.GetAsync("/api/assets/" + asset.GetProperty("uid").GetString(), Ct));
        Assert.Equal(0, detail.GetProperty("tags").GetArrayLength());
        var assign = await SetTagsAsync(owner, asset, tag);
        Assert.Equal(HttpStatusCode.BadRequest, assign.StatusCode);

        await owner.PostAsync("/api/tags/" + tag.GetProperty("uid").GetString() + "/restore", null, Ct);
        var restored = await DataAsync(await owner.GetAsync("/api/assets/" + asset.GetProperty("uid").GetString(), Ct));
        Assert.Equal(1, restored.GetProperty("tags").GetArrayLength());
    }

    [Fact]
    public async Task Anonymous_visitors_only_see_tags_of_public_assets()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var shown = await CreateTagAsync(owner, Unique("shown"));
        var hidden = await CreateTagAsync(owner, Unique("hidden"));
        await SetTagsAsync(owner, await CreateAssetAsync(owner, Unique("Public Helper"), "Public"), shown);
        await SetTagsAsync(owner, await CreateAssetAsync(owner, Unique("Private Helper"), "Private"), hidden, shown);

        var anon = factory.CreateClient();
        var tags = await DataAsync(await anon.GetAsync("/api/tags?pageSize=100", Ct));
        var uids = tags.EnumerateArray().Select(t => t.GetProperty("uid").GetString()).ToList();
        Assert.Contains(shown.GetProperty("uid").GetString(), uids);
        Assert.DoesNotContain(hidden.GetProperty("uid").GetString(), uids);
        var shownRow = tags.EnumerateArray().Single(t => t.GetProperty("uid").GetString() == shown.GetProperty("uid").GetString());
        Assert.Equal(1, shownRow.GetProperty("assetCount").GetInt32());
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync("/api/tags/" + hidden.GetProperty("uid").GetString(), Ct)).StatusCode);
    }
}
