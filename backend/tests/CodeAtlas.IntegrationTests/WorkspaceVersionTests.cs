using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 6: a version from the editor workspace's saved files (D-38).</summary>
public sealed class WorkspaceVersionTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly string[] SizeOptions = ["sm", "lg"];

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    private static string Uid(JsonElement item) => item.GetProperty("uid").GetString()!;

    /// <summary>An asset at 1.0.1 with a file, a doc and a property, and its open workspace.</summary>
    private static async Task<(string AssetUid, JsonElement Workspace)> AssetWithWorkspaceAsync(HttpClient owner)
    {
        var name = "Workspace version " + Guid.NewGuid().ToString("N")[..8];
        var asset = await DataAsync(await owner.PostAsJsonAsync("/api/assets", new { name, summary = "s", typeCode = "component", technologyCode = "react", visibility = "Private" }, Ct));
        var saved = await owner.PostAsJsonAsync(
            $"/api/assets/{Uid(asset)}/versions",
            new
            {
                bump = "patch",
                baseVersion = "1.0.0",
                changeDescription = "First",
                files = new[] { new { path = "preview.tsx", content = "export default () => 1;" } },
                docs = new[] { new { section = "overview", markdown = "# Card" } },
                properties = new[] { new { name = "size", kind = "select", schema = new { options = SizeOptions }, defaultValue = "sm", isRequired = false } },
            },
            Ct);
        Assert.Equal(HttpStatusCode.Created, saved.StatusCode);
        var workspace = await DataAsync(await owner.PostAsync($"/api/assets/{Uid(asset)}/workspace", null, Ct));
        return (Uid(asset), workspace);
    }

    private static async Task<JsonElement> SaveDraftAsync(HttpClient owner, JsonElement workspace, string content)
    {
        var response = await owner.PutAsJsonAsync(
            $"/api/workspaces/{Uid(workspace)}/files",
            new { revision = workspace.GetProperty("revision").GetInt32(), files = new[] { new { path = "preview.tsx", content }, new { path = "util.ts", content = "export {}" } }, folders = Array.Empty<string>() },
            Ct);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await DataAsync(response);
    }

    private static Task<HttpResponseMessage> CreateVersionAsync(HttpClient owner, JsonElement workspace, string bump = "minor", string? description = "From the editor") =>
        owner.PostAsJsonAsync($"/api/workspaces/{Uid(workspace)}/versions", new { revision = workspace.GetProperty("revision").GetInt32(), bump, changeDescription = description }, Ct);

    [Fact]
    public async Task The_saved_drafts_become_the_next_version_with_docs_and_properties_carried_over()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var (assetUid, workspace) = await AssetWithWorkspaceAsync(owner);
        var saved = await SaveDraftAsync(owner, workspace, "export default () => 2;");

        var created = await CreateVersionAsync(owner, saved);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var version = await DataAsync(created);
        Assert.Equal("1.1.0", version.GetProperty("version").GetString());
        Assert.Equal("From the editor", version.GetProperty("changeDescription").GetString());
        Assert.Equal(["preview.tsx", "util.ts"], version.GetProperty("files").EnumerateArray().Select(f => f.GetProperty("path").GetString()));
        Assert.Equal("export default () => 2;", version.GetProperty("files")[0].GetProperty("content").GetString());
        Assert.Equal("overview", version.GetProperty("docs")[0].GetProperty("section").GetString());
        Assert.Equal("size", version.GetProperty("properties")[0].GetProperty("name").GetString());

        var reopened = await DataAsync(await owner.GetAsync($"/api/workspaces/{Uid(workspace)}", Ct));
        Assert.Equal("1.1.0", reopened.GetProperty("baseVersion").GetString());
        Assert.Equal("1.1.0", reopened.GetProperty("currentVersion").GetString());
        Assert.Equal(2, reopened.GetProperty("files").GetArrayLength());

        var unchanged = await CreateVersionAsync(owner, reopened, "patch");
        Assert.Equal(HttpStatusCode.BadRequest, unchanged.StatusCode);
        Assert.Equal("1.1.0", (await DataAsync(await owner.GetAsync($"/api/assets/{assetUid}", Ct))).GetProperty("currentVersion").GetString());
    }

    [Fact]
    public async Task A_newer_version_a_stale_revision_or_a_too_long_description_is_refused()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var (assetUid, workspace) = await AssetWithWorkspaceAsync(owner);
        var saved = await SaveDraftAsync(owner, workspace, "export default () => 3;");

        Assert.Equal(HttpStatusCode.BadRequest, (await CreateVersionAsync(owner, saved, description: new string('x', 1001))).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await CreateVersionAsync(owner, workspace)).StatusCode);

        var elsewhere = await owner.PostAsJsonAsync(
            $"/api/assets/{assetUid}/versions",
            new { bump = "patch", baseVersion = "1.0.1", changeDescription = "Elsewhere", files = new[] { new { path = "other.ts", content = "x" } } },
            Ct);
        Assert.Equal(HttpStatusCode.Created, elsewhere.StatusCode);
        var stale = await CreateVersionAsync(owner, saved);
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        Assert.Contains("Reset", (await stale.ReadEnvelopeAsync()).GetProperty("error").GetProperty("message").GetString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_version_from_the_editor_needs_no_description()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var (_, workspace) = await AssetWithWorkspaceAsync(owner);
        var saved = await SaveDraftAsync(owner, workspace, "export default () => 4;");

        var created = await CreateVersionAsync(owner, saved, description: " ");
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.Equal(string.Empty, (await DataAsync(created)).GetProperty("changeDescription").GetString());
    }

    [Fact]
    public async Task Scratch_projects_and_visitors_cannot_create_versions()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var scratch = await DataAsync(await owner.PostAsJsonAsync("/api/workspaces", new { name = "Scratch " + Guid.NewGuid().ToString("N")[..6], files = new[] { new { path = "a.ts", content = "x" } } }, Ct));
        Assert.Equal(HttpStatusCode.BadRequest, (await CreateVersionAsync(owner, scratch)).StatusCode);

        var (_, workspace) = await AssetWithWorkspaceAsync(owner);
        Assert.Equal(HttpStatusCode.Unauthorized, (await CreateVersionAsync(factory.CreateClient(), workspace)).StatusCode);
    }
}
