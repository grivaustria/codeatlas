using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CodeAtlas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 6: required descriptions (D-40), restore (D-41) and compare (D-42).</summary>
public sealed class VersionManagementTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly string[] SizeOptions = ["sm", "lg"];

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    private static string Message(JsonElement envelope) => envelope.GetProperty("error").GetProperty("message").GetString()!;

    private static async Task<string> CreateAssetAsync(HttpClient owner, string visibility = "Private")
    {
        var name = "Managed " + Guid.NewGuid().ToString("N")[..8];
        var response = await owner.PostAsJsonAsync("/api/assets", new { name, summary = "s", typeCode = "helper", technologyCode = "typescript", visibility, licenseCode = TestLicense.CodeFor(visibility), copyrightHolder = TestLicense.Holder, copyrightYear = TestLicense.Year }, Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await DataAsync(response)).GetProperty("uid").GetString()!;
    }

    private static Task<HttpResponseMessage> SaveAsync(HttpClient owner, string uid, string baseVersion, object[] files, string? description = "Change", object[]? docs = null, object[]? properties = null) =>
        owner.PostAsJsonAsync($"/api/assets/{uid}/versions", new { bump = "patch", baseVersion, changeDescription = description, files, docs = docs ?? [], properties = properties ?? [] }, Ct);

    private static object File(string path, string content) => new { path, content };

    /// <summary>1.0.1 (a, b), then 1.0.2 (a changed, b removed, c added, a doc and a property).</summary>
    private static async Task<string> TwoVersionsAsync(HttpClient owner, string visibility = "Private")
    {
        var uid = await CreateAssetAsync(owner, visibility);
        Assert.Equal(HttpStatusCode.Created, (await SaveAsync(owner, uid, "1.0.0", [File("a.ts", "one"), File("b.ts", "bee")])).StatusCode);
        var second = await SaveAsync(
            owner,
            uid,
            "1.0.1",
            [File("a.ts", "two"), File("c.ts", "sea")],
            docs: [new { section = "overview", markdown = "# Hello" }],
            properties: [new { name = "size", kind = "select", schema = new { options = SizeOptions }, defaultValue = "sm", isRequired = false }]);
        Assert.Equal(HttpStatusCode.Created, second.StatusCode);
        return uid;
    }

    [Theory]
    [InlineData(null)]
    [InlineData("   ")]
    public async Task A_new_version_may_have_no_description(string? description)
    {
        var owner = await factory.CreateOwnerClientAsync();
        var uid = await CreateAssetAsync(owner);

        var response = await SaveAsync(owner, uid, "1.0.0", [File("a.ts", "x")], description);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(string.Empty, (await DataAsync(response)).GetProperty("changeDescription").GetString());
    }

    [Fact]
    public async Task A_description_is_trimmed_and_limited_to_1000_characters()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var uid = await CreateAssetAsync(owner);

        var tooLong = await SaveAsync(owner, uid, "1.0.0", [File("a.ts", "x")], new string('x', 1001));
        Assert.Equal(HttpStatusCode.BadRequest, tooLong.StatusCode);
        Assert.Contains("ChangeDescription", Message(await tooLong.ReadEnvelopeAsync()), StringComparison.Ordinal);

        var saved = await SaveAsync(owner, uid, "1.0.0", [File("a.ts", "x")], "  Fixed rounding  ");
        Assert.Equal("Fixed rounding", (await DataAsync(saved)).GetProperty("changeDescription").GetString());
    }

    [Fact]
    public async Task Restore_needs_no_description()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var uid = await TwoVersionsAsync(owner);

        var restored = await owner.PostAsJsonAsync($"/api/assets/{uid}/versions/1.0.1/restore", new { bump = "patch" }, Ct);
        Assert.Equal(HttpStatusCode.Created, restored.StatusCode);
        var data = await DataAsync(restored);
        Assert.Equal("1.0.1", data.GetProperty("restoredFrom").GetString());
        Assert.Equal(string.Empty, data.GetProperty("changeDescription").GetString());
    }

    [Fact]
    public async Task Restore_creates_a_new_current_version_with_the_old_content_and_leaves_history_alone()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var uid = await TwoVersionsAsync(owner);

        var restored = await owner.PostAsJsonAsync($"/api/assets/{uid}/versions/1.0.1/restore", new { bump = "minor", changeDescription = "Back to the first files" }, Ct);
        Assert.Equal(HttpStatusCode.Created, restored.StatusCode);
        var v110 = await DataAsync(restored);
        Assert.Equal("1.1.0", v110.GetProperty("version").GetString());
        Assert.Equal("1.0.1", v110.GetProperty("restoredFrom").GetString());
        Assert.True(v110.GetProperty("isCurrent").GetBoolean());
        Assert.Equal(["a.ts", "b.ts"], v110.GetProperty("files").EnumerateArray().Select(f => f.GetProperty("path").GetString()));
        Assert.Equal("one", v110.GetProperty("files")[0].GetProperty("content").GetString());
        Assert.Empty(v110.GetProperty("properties").EnumerateArray());

        var v102 = await DataAsync(await owner.GetAsync($"/api/assets/{uid}/versions/1.0.2", Ct));
        Assert.Equal("two", v102.GetProperty("files")[0].GetProperty("content").GetString());
        Assert.Equal(JsonValueKind.Null, v102.GetProperty("restoredFrom").ValueKind);

        var history = await DataAsync(await owner.GetAsync($"/api/assets/{uid}/versions", Ct));
        var top = history.EnumerateArray().First();
        Assert.Equal("1.1.0", top.GetProperty("version").GetString());
        Assert.Equal("1.0.1", top.GetProperty("restoredFrom").GetString());

        var again = await owner.PostAsJsonAsync($"/api/assets/{uid}/versions/1.0.1/restore", new { bump = "patch", changeDescription = "Again" }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, again.StatusCode);
        Assert.Contains("Nothing changed", Message(await again.ReadEnvelopeAsync()), StringComparison.Ordinal);

        Assert.Equal(HttpStatusCode.NotFound, (await owner.PostAsJsonAsync($"/api/assets/{uid}/versions/9.9.9/restore", new { bump = "patch", changeDescription = "x" }, Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClient().PostAsJsonAsync($"/api/assets/{uid}/versions/1.0.1/restore", new { bump = "patch", changeDescription = "x" }, Ct)).StatusCode);
    }

    [Fact]
    public async Task Compare_reports_added_removed_modified_and_unchanged_entries()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var uid = await TwoVersionsAsync(owner);

        var diff = await DataAsync(await owner.GetAsync($"/api/assets/{uid}/versions/compare?from=1.0.1&to=current", Ct));
        var entries = diff.EnumerateArray().ToDictionary(e => e.GetProperty("path").GetString()!, e => e);
        Assert.Equal(["a.ts", "b.ts", "c.ts", "docs/overview.md", "properties.json"], entries.Keys);
        Assert.Equal("modified", entries["a.ts"].GetProperty("status").GetString());
        Assert.Equal("one", entries["a.ts"].GetProperty("fromText").GetString());
        Assert.Equal("two", entries["a.ts"].GetProperty("toText").GetString());
        Assert.Equal("removed", entries["b.ts"].GetProperty("status").GetString());
        Assert.Equal(JsonValueKind.Null, entries["b.ts"].GetProperty("toText").ValueKind);
        Assert.Equal("added", entries["c.ts"].GetProperty("status").GetString());
        Assert.Equal("doc", entries["docs/overview.md"].GetProperty("kind").GetString());
        Assert.Equal("added", entries["properties.json"].GetProperty("status").GetString());
        Assert.Contains("\"size\"", entries["properties.json"].GetProperty("toText").GetString(), StringComparison.Ordinal);

        var reverse = await DataAsync(await owner.GetAsync($"/api/assets/{uid}/versions/compare?from=1.0.2&to=1.0.1", Ct));
        Assert.Equal("added", reverse.EnumerateArray().Single(e => e.GetProperty("path").GetString() == "b.ts").GetProperty("status").GetString());

        Assert.Equal(HttpStatusCode.BadRequest, (await owner.GetAsync($"/api/assets/{uid}/versions/compare?from=1.0.2&to=current", Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync($"/api/assets/{uid}/versions/compare?from=1.0.1&to=7.0.0", Ct)).StatusCode);
    }

    [Fact]
    public async Task Visitors_compare_public_assets_only()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var anon = factory.CreateClient();
        var publicUid = await TwoVersionsAsync(owner, "Public");
        var privateUid = await TwoVersionsAsync(owner);

        Assert.Equal(HttpStatusCode.OK, (await anon.GetAsync($"/api/assets/{publicUid}/versions/compare?from=1.0.1&to=1.0.2", Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync($"/api/assets/{privateUid}/versions/compare?from=1.0.1&to=1.0.2", Ct)).StatusCode);
    }

    [Fact]
    public async Task Restore_writes_an_audit_row_naming_the_source_version()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var uid = await TwoVersionsAsync(owner);
        var restored = await owner.PostAsJsonAsync($"/api/assets/{uid}/versions/1.0.1/restore", new { bump = "patch", changeDescription = "Audit me" }, Ct);
        Assert.Equal(HttpStatusCode.Created, restored.StatusCode);

        using var scope = factory.Services.CreateScope();
        await using var logs = await scope.ServiceProvider.GetRequiredService<IDbContextFactory<LogsDbContext>>().CreateDbContextAsync(Ct);
        var rows = await logs.AuditLogs.AsNoTracking().Where(a => a.EntityName == "AssetVersion" && a.Action == "Create").Select(a => a.NewData!).ToListAsync(Ct);
        Assert.Contains(rows, data => data.Contains("Audit me", StringComparison.Ordinal) && data.Contains("RestoredFromVersionId", StringComparison.Ordinal));
    }
}
