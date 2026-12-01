using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 5 Scratch Workspace (D-35) and promote to asset (D-36).</summary>
public sealed class ScratchTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Url = "/api/workspaces";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    private static string Uid(JsonElement item) => item.GetProperty("uid").GetString()!;

    private static string Unique(string prefix) => prefix + Guid.NewGuid().ToString("N")[..8];

    private static async Task<JsonElement> CreateAsync(HttpClient owner, string? name = null, object[]? files = null)
    {
        var response = await owner.PostAsJsonAsync(
            Url,
            new { name = name ?? Unique("Scratch "), template = "react-ts", files = files ?? [new { path = "preview.tsx", content = "export default function P() { return null; }" }] },
            Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await DataAsync(response);
    }

    private static async Task<string[]> ListNamesAsync(HttpClient owner, bool archived = false) =>
        (await DataAsync(await owner.GetAsync(Url + "?archived=" + archived.ToString().ToLowerInvariant(), Ct)))
            .EnumerateArray().Select(w => w.GetProperty("name").GetString()!).ToArray();

    private static object AssetFields(string name) =>
        new { name, summary = "Promoted", typeCode = "component", technologyCode = "react", visibility = "Private" };

    [Fact]
    public async Task Scratch_projects_are_created_listed_saved_and_renamed()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var name = Unique("Scratch ");
        var created = await CreateAsync(owner, name);
        Assert.Equal("scratch", created.GetProperty("kind").GetString());
        Assert.Equal("react-ts", created.GetProperty("template").GetString());
        Assert.Equal(JsonValueKind.Null, created.GetProperty("assetUid").ValueKind);
        Assert.Contains(name, await ListNamesAsync(owner));

        var saved = await owner.PutAsJsonAsync(
            $"{Url}/{Uid(created)}/files",
            new { revision = created.GetProperty("revision").GetInt32(), files = new[] { new { path = "preview.tsx", content = "// changed" }, new { path = "util.ts", content = "export {}" } } },
            Ct);
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);

        var renamed = await owner.PutAsJsonAsync($"{Url}/{Uid(created)}/name", new { name = name + " v2" }, Ct);
        Assert.Equal(name + " v2", (await DataAsync(renamed)).GetProperty("name").GetString());
        var row = (await DataAsync(await owner.GetAsync(Url, Ct))).EnumerateArray().Single(w => Uid(w) == Uid(created));
        Assert.Equal(2, row.GetProperty("fileCount").GetInt32());
    }

    [Fact]
    public async Task Archived_projects_leave_the_list_until_restored_and_have_no_reset()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var name = Unique("Archive ");
        var created = await CreateAsync(owner, name);

        var reset = await owner.PostAsync($"{Url}/{Uid(created)}/reset", null, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, reset.StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await owner.PostAsync($"{Url}/{Uid(created)}/archive", null, Ct)).StatusCode);
        Assert.DoesNotContain(name, await ListNamesAsync(owner));
        Assert.Contains(name, await ListNamesAsync(owner, archived: true));
        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync($"{Url}/{Uid(created)}", Ct)).StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await owner.PostAsync($"{Url}/{Uid(created)}/restore", null, Ct)).StatusCode);
        Assert.Contains(name, await ListNamesAsync(owner));
    }

    [Fact]
    public async Task Invalid_scratch_input_is_rejected()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var noName = await owner.PostAsJsonAsync(Url, new { name = "  ", files = Array.Empty<object>() }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, noName.StatusCode);
        var badTemplate = await owner.PostAsJsonAsync(Url, new { name = "x", template = "angular" }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, badTemplate.StatusCode);
        var badPath = await owner.PostAsJsonAsync(Url, new { name = "x", files = new[] { new { path = "../up.ts", content = "" } } }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, badPath.StatusCode);
    }

    [Fact]
    public async Task Promote_registers_version_1_0_0_and_turns_the_scratch_into_the_asset_workspace()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var scratchName = Unique("Promote ");
        var created = await CreateAsync(owner, scratchName);
        var assetName = Unique("Promoted card ");

        var promoted = await owner.PostAsJsonAsync($"{Url}/{Uid(created)}/promote", new { revision = created.GetProperty("revision").GetInt32(), asset = AssetFields(assetName) }, Ct);
        Assert.Equal(HttpStatusCode.Created, promoted.StatusCode);
        var asset = await DataAsync(promoted);
        Assert.Equal("1.0.0", asset.GetProperty("currentVersion").GetString());

        var version = await DataAsync(await owner.GetAsync($"/api/assets/{Uid(asset)}/versions/current", Ct));
        Assert.Equal(["preview.tsx"], version.GetProperty("files").EnumerateArray().Select(f => f.GetProperty("path").GetString()));
        Assert.Equal("Promoted from the Scratch Workspace", version.GetProperty("changeDescription").GetString());

        var workspace = await DataAsync(await owner.PostAsync($"/api/assets/{Uid(asset)}/workspace", null, Ct));
        Assert.Equal(Uid(created), Uid(workspace));
        Assert.Equal("asset", workspace.GetProperty("kind").GetString());
        Assert.Equal("1.0.0", workspace.GetProperty("baseVersion").GetString());
        Assert.Equal("react-ts", workspace.GetProperty("template").GetString());
        Assert.Equal(assetName, workspace.GetProperty("name").GetString());
        Assert.DoesNotContain(scratchName, await ListNamesAsync(owner));

        var again = await owner.PostAsJsonAsync($"{Url}/{Uid(created)}/promote", new { revision = workspace.GetProperty("revision").GetInt32(), asset = AssetFields(Unique("Twice ")) }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, again.StatusCode);
    }

    [Fact]
    public async Task Promote_needs_the_saved_revision_files_valid_fields_and_the_owner()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var created = await CreateAsync(owner);
        var stale = await owner.PostAsJsonAsync($"{Url}/{Uid(created)}/promote", new { revision = 99, asset = AssetFields(Unique("Stale ")) }, Ct);
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);

        var badType = await owner.PostAsJsonAsync(
            $"{Url}/{Uid(created)}/promote",
            new { revision = created.GetProperty("revision").GetInt32(), asset = new { name = "x", summary = "s", typeCode = "nope", visibility = "Private" } },
            Ct);
        Assert.Equal(HttpStatusCode.BadRequest, badType.StatusCode);
        Assert.Equal("scratch", (await DataAsync(await owner.GetAsync($"{Url}/{Uid(created)}", Ct))).GetProperty("kind").GetString());

        var empty = await CreateAsync(owner, files: []);
        var noFiles = await owner.PostAsJsonAsync($"{Url}/{Uid(empty)}/promote", new { revision = empty.GetProperty("revision").GetInt32(), asset = AssetFields(Unique("Empty ")) }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, noFiles.StatusCode);

        var anon = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.GetAsync(Url, Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.PostAsJsonAsync($"{Url}/{Uid(created)}/promote", new { revision = 1, asset = AssetFields("x") }, Ct)).StatusCode);
    }
}
