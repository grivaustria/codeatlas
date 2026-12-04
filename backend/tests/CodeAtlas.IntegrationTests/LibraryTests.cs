using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 1 library: reference data, categories, assets, visibility and the dashboard.</summary>
public sealed class LibraryTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    private static async Task<JsonElement> CreateAssetAsync(HttpClient owner, string name, string visibility, string type = "component", string? technology = "react", Guid? category = null)
    {
        var response = await owner.PostAsJsonAsync("/api/assets", new { name, summary = name + " summary", typeCode = type, technologyCode = technology, categoryUid = category, visibility, licenseCode = TestLicense.CodeFor(visibility), copyrightHolder = TestLicense.Holder, copyrightYear = TestLicense.Year }, Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await DataAsync(response);
    }

    [Fact]
    public async Task Reference_data_is_seeded_and_readable_anonymously()
    {
        var anon = factory.CreateClient();
        var types = await DataAsync(await anon.GetAsync("/api/assetTypes", Ct));
        Assert.Equal(["component", "helper", "hook", "snippet"], types.EnumerateArray().Select(t => t.GetProperty("code").GetString()).ToArray());
        var technologies = await DataAsync(await anon.GetAsync("/api/technologies?sort=code", Ct));
        Assert.Contains("react", technologies.EnumerateArray().Select(t => t.GetProperty("code").GetString()));
    }

    [Theory]
    [InlineData("/api/assets")]
    [InlineData("/api/categories")]
    [InlineData("/api/assetTypes")]
    [InlineData("/api/technologies")]
    public async Task Writes_require_the_owner(string path)
    {
        var response = await factory.CreateClient().PostAsJsonAsync(path, new { name = "x" }, Ct);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("UNAUTHORIZED", (await response.ReadEnvelopeAsync()).ErrorType());
    }

    [Fact]
    public async Task Anonymous_visitors_only_see_public_assets()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var shown = await CreateAssetAsync(owner, "Visible Card " + Guid.NewGuid().ToString("N")[..6], "Public");
        var hidden = await CreateAssetAsync(owner, "Secret Card " + Guid.NewGuid().ToString("N")[..6], "Private");

        var anon = factory.CreateClient();
        var list = await anon.GetAsync("/api/assets?pageSize=100&visibility=Private&isActive=false", Ct);
        var uids = (await DataAsync(list)).EnumerateArray().Select(a => a.GetProperty("uid").GetString()).ToList();
        Assert.Contains(shown.GetProperty("uid").GetString(), uids);
        Assert.DoesNotContain(hidden.GetProperty("uid").GetString(), uids);
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync("/api/assets/" + hidden.GetProperty("slug").GetString(), Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await anon.GetAsync("/api/assets/" + shown.GetProperty("slug").GetString(), Ct)).StatusCode);

        var ownerList = await DataAsync(await owner.GetAsync("/api/assets?visibility=Private&pageSize=100", Ct));
        Assert.Contains(hidden.GetProperty("uid").GetString(), ownerList.EnumerateArray().Select(a => a.GetProperty("uid").GetString()));
    }

    [Fact]
    public async Task Assets_page_filter_and_sort_in_the_contract()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var marker = "pager" + Guid.NewGuid().ToString("N")[..6];
        for (var i = 0; i < 3; i++)
        {
            await CreateAssetAsync(owner, marker + " hook " + i, "Public", type: "hook", technology: "typescript");
        }

        var response = await owner.GetAsync($"/api/assets?search={marker}&type=hook&technology=typescript&pageSize=2&page=2&sort=name", Ct);
        var envelope = await response.ReadEnvelopeAsync();
        var meta = envelope.GetProperty("meta");
        Assert.Equal(2, meta.GetProperty("page").GetInt32());
        Assert.Equal(3, meta.GetProperty("totalCount").GetInt32());
        Assert.Equal(2, meta.GetProperty("totalPages").GetInt32());
        Assert.Equal("name", meta.GetProperty("sort").GetString());
        Assert.Equal("hook", meta.GetProperty("filters").GetProperty("type").GetString());
        Assert.Equal(marker + " hook 2", envelope.GetProperty("data")[0].GetProperty("name").GetString());

        var bad = await owner.GetAsync("/api/assets?sort=summary", Ct);
        Assert.Equal("INVALID_SORT", (await bad.ReadEnvelopeAsync()).ErrorType());
    }

    [Fact]
    public async Task Asset_slugs_are_unique_and_inputs_are_validated()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var name = "Same Name " + Guid.NewGuid().ToString("N")[..6];
        var first = await CreateAssetAsync(owner, name, "Private");
        var second = await CreateAssetAsync(owner, name, "Private");
        Assert.Equal(first.GetProperty("slug").GetString() + "-2", second.GetProperty("slug").GetString());

        var badType = await owner.PostAsJsonAsync("/api/assets", new { name = "x", summary = "y", typeCode = "nope", visibility = "Public" }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, badType.StatusCode);
        var badVisibility = await owner.PostAsJsonAsync("/api/assets", new { name = "x", summary = "y", typeCode = "hook", visibility = "Secret" }, Ct);
        Assert.Equal("VALIDATION_ERROR", (await badVisibility.ReadEnvelopeAsync()).ErrorType());
    }

    [Fact]
    public async Task Categories_nest_without_cycles_and_block_archiving_while_in_use()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var parent = await DataAsync(await owner.PostAsJsonAsync("/api/categories", new { name = "Data Display", sortOrder = 1 }, Ct));
        var child = await DataAsync(await owner.PostAsJsonAsync("/api/categories", new { name = "Tables", parentUid = parent.GetProperty("uid").GetGuid(), sortOrder = 1 }, Ct));
        Assert.Equal("Data Display", child.GetProperty("parentName").GetString());

        var cycle = await owner.PutAsJsonAsync("/api/categories/" + parent.GetProperty("uid").GetString(), new { name = "Data Display", parentUid = child.GetProperty("uid").GetGuid(), sortOrder = 1 }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, cycle.StatusCode);

        var archiveParent = await owner.PostAsync("/api/categories/" + parent.GetProperty("uid").GetString() + "/archive", null, Ct);
        Assert.Equal(HttpStatusCode.Conflict, archiveParent.StatusCode);
        Assert.Equal("IN_USE", (await archiveParent.ReadEnvelopeAsync()).ErrorType());

        await CreateAssetAsync(owner, "Sortable Table " + Guid.NewGuid().ToString("N")[..6], "Public", category: child.GetProperty("uid").GetGuid());
        var counted = await DataAsync(await owner.GetAsync("/api/categories/" + child.GetProperty("uid").GetString(), Ct));
        Assert.Equal(1, counted.GetProperty("assetCount").GetInt32());
    }

    [Fact]
    public async Task Archiving_hides_an_asset_and_restore_brings_it_back()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner, "Archivable " + Guid.NewGuid().ToString("N")[..6], "Public");
        var uid = asset.GetProperty("uid").GetString();

        Assert.False((await DataAsync(await owner.PostAsync($"/api/assets/{uid}/archive", null, Ct))).GetProperty("isActive").GetBoolean());
        Assert.Equal(HttpStatusCode.NotFound, (await factory.CreateClient().GetAsync("/api/assets/" + uid, Ct)).StatusCode);
        var archived = await DataAsync(await owner.GetAsync("/api/assets?isActive=false&pageSize=100", Ct));
        Assert.Contains(uid, archived.EnumerateArray().Select(a => a.GetProperty("uid").GetString()));

        Assert.True((await DataAsync(await owner.PostAsync($"/api/assets/{uid}/restore", null, Ct))).GetProperty("isActive").GetBoolean());
    }

    [Fact]
    public async Task An_asset_type_in_use_cannot_be_archived()
    {
        var owner = await factory.CreateOwnerClientAsync();
        await CreateAssetAsync(owner, "Snippet In Use " + Guid.NewGuid().ToString("N")[..6], "Private", type: "snippet", technology: null);
        var types = await DataAsync(await owner.GetAsync("/api/assetTypes", Ct));
        var snippet = types.EnumerateArray().Single(t => t.GetProperty("code").GetString() == "snippet");

        var response = await owner.PostAsync("/api/assetTypes/" + snippet.GetProperty("uid").GetString() + "/archive", null, Ct);
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task The_dashboard_counts_what_the_caller_may_see()
    {
        var owner = await factory.CreateOwnerClientAsync();
        await CreateAssetAsync(owner, "Dash Public " + Guid.NewGuid().ToString("N")[..6], "Public", type: "helper", technology: "typescript");
        await CreateAssetAsync(owner, "Dash Private " + Guid.NewGuid().ToString("N")[..6], "Private", type: "helper", technology: "typescript");

        var ownerView = await DataAsync(await owner.GetAsync("/api/dashboard/summary", Ct));
        var anonView = await DataAsync(await factory.CreateClient().GetAsync("/api/dashboard/summary", Ct));
        Assert.True(ownerView.GetProperty("totalAssets").GetInt32() > anonView.GetProperty("totalAssets").GetInt32());
        Assert.Equal(4, ownerView.GetProperty("byType").GetArrayLength());
        Assert.InRange(ownerView.GetProperty("recentlyAdded").GetArrayLength(), 1, 5);
        Assert.All(anonView.GetProperty("recentlyAdded").EnumerateArray(), a => Assert.Equal("Public", a.GetProperty("visibility").GetString()));
    }

    [Fact]
    public async Task A_visitor_does_not_count_Private_assets_in_a_category()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var category = await DataAsync(await owner.PostAsJsonAsync("/api/categories", new { name = "Private only " + Guid.NewGuid().ToString("N")[..6], sortOrder = 1 }, Ct));
        var uid = category.GetProperty("uid").GetGuid();
        await CreateAssetAsync(owner, "Hidden " + Guid.NewGuid().ToString("N")[..6], "Private", category: uid);
        await CreateAssetAsync(owner, "Shown " + Guid.NewGuid().ToString("N")[..6], "Public", category: uid);

        Assert.Equal(2, (await DataAsync(await owner.GetAsync($"/api/categories/{uid}", Ct))).GetProperty("assetCount").GetInt32());
        var visitor = factory.CreateClient();
        Assert.Equal(1, (await DataAsync(await visitor.GetAsync($"/api/categories/{uid}", Ct))).GetProperty("assetCount").GetInt32());
        var listed = (await DataAsync(await visitor.GetAsync("/api/categories?pageSize=100", Ct))).EnumerateArray().Single(c => c.GetProperty("uid").GetGuid() == uid);
        Assert.Equal(1, listed.GetProperty("assetCount").GetInt32());
    }

    [Fact]
    public async Task Visitors_see_only_categories_that_lead_to_a_Public_asset()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var suffix = Guid.NewGuid().ToString("N")[..6];
        var parent = (await DataAsync(await owner.PostAsJsonAsync("/api/categories", new { name = "Parent " + suffix, sortOrder = 1 }, Ct))).GetProperty("uid").GetGuid();
        var child = (await DataAsync(await owner.PostAsJsonAsync("/api/categories", new { name = "Child " + suffix, parentUid = parent, sortOrder = 1 }, Ct))).GetProperty("uid").GetGuid();
        var hidden = (await DataAsync(await owner.PostAsJsonAsync("/api/categories", new { name = "Hidden " + suffix, sortOrder = 1 }, Ct))).GetProperty("uid").GetGuid();
        await CreateAssetAsync(owner, "Public child " + suffix, "Public", category: child);
        await CreateAssetAsync(owner, "Private only " + suffix, "Private", category: hidden);

        var visitor = factory.CreateClient();
        Assert.Equal(HttpStatusCode.NotFound, (await visitor.GetAsync($"/api/categories/{hidden}", Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await visitor.GetAsync($"/api/categories/{parent}", Ct)).StatusCode);
        var listed = (await DataAsync(await visitor.GetAsync("/api/categories?pageSize=100", Ct))).EnumerateArray().Select(c => c.GetProperty("uid").GetGuid()).ToList();
        Assert.Contains(parent, listed);
        Assert.Contains(child, listed);
        Assert.DoesNotContain(hidden, listed);
        Assert.Equal(HttpStatusCode.OK, (await owner.GetAsync($"/api/categories/{hidden}", Ct)).StatusCode);
    }
}
