using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CodeAtlas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 3 workspaces: open from the current version, draft saves with revisions, session restore, reset (D-20…D-23).</summary>
public sealed class WorkspaceTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly string[] FirstTabs = ["src/one.ts"];
    private static readonly string[] SecondTabs = ["src/two.ts", "src/one.ts", "ghost.ts"];
    private static readonly int[] NotAnObject = [1, 2];

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    private static string Uid(JsonElement item) => item.GetProperty("uid").GetString()!;

    private static async Task<JsonElement> CreateAssetWithFileAsync(HttpClient owner, string content = "export const one = 1;")
    {
        var name = "Workspace " + Guid.NewGuid().ToString("N")[..8];
        var created = await owner.PostAsJsonAsync("/api/assets", new { name, summary = "s", typeCode = "helper", technologyCode = "typescript", visibility = "Private" }, Ct);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var asset = await DataAsync(created);
        var version = await owner.PostAsJsonAsync(
            $"/api/assets/{Uid(asset)}/versions",
            new { bump = "patch", baseVersion = "1.0.0", changeDescription = "First file", files = new[] { new { path = "src/one.ts", content } } },
            Ct);
        Assert.Equal(HttpStatusCode.Created, version.StatusCode);
        return asset;
    }

    private static async Task<JsonElement> OpenAsync(HttpClient owner, JsonElement asset)
    {
        var response = await owner.PostAsync($"/api/assets/{Uid(asset)}/workspace", null, Ct);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await DataAsync(response);
    }

    private static Task<HttpResponseMessage> SaveAsync(HttpClient owner, JsonElement workspace, int revision, object[] files, string[]? folders = null) =>
        owner.PutAsJsonAsync($"/api/workspaces/{Uid(workspace)}/files", new { revision, files, folders = folders ?? [] }, Ct);

    private static string[] Paths(JsonElement workspace) =>
        workspace.GetProperty("files").EnumerateArray().Select(f => f.GetProperty("path").GetString()!).ToArray();

    [Fact]
    public async Task Opening_copies_the_current_version_once()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetWithFileAsync(owner);

        var first = await OpenAsync(owner, asset);
        Assert.Equal("1.0.1", first.GetProperty("baseVersion").GetString());
        Assert.Equal("1.0.1", first.GetProperty("currentVersion").GetString());
        Assert.Equal(["src/one.ts"], Paths(first));
        Assert.Equal("typescript", first.GetProperty("files")[0].GetProperty("language").GetString());
        Assert.Equal(JsonValueKind.Null, first.GetProperty("session").ValueKind);

        var second = await OpenAsync(owner, asset);
        Assert.Equal(Uid(first), Uid(second));
    }

    [Fact]
    public async Task Visitors_cannot_reach_workspaces()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetWithFileAsync(owner);
        var workspace = await OpenAsync(owner, asset);
        var anon = factory.CreateClient();

        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.PostAsync($"/api/assets/{Uid(asset)}/workspace", null, Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.GetAsync($"/api/workspaces/{Uid(workspace)}", Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SaveAsync(anon, workspace, 1, [])).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.PostAsync($"/api/workspaces/{Uid(workspace)}/reset", null, Ct)).StatusCode);
    }

    [Fact]
    public async Task Saving_drafts_writes_the_set_bumps_the_revision_and_leaves_versions_alone()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetWithFileAsync(owner);
        var workspace = await OpenAsync(owner, asset);
        var revision = workspace.GetProperty("revision").GetInt32();

        var saved = await SaveAsync(owner, workspace, revision,
            [
                new { path = "src/one.ts", content = "export const one = 11;" },
                new { path = "src/deep/nested/two.tsx", content = "export const Two = () => null;" },
                new { path = "README.md", content = "# Notes" },
            ],
            ["empty", "src/deep", "src/deep/nested"]);
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        var body = await DataAsync(saved);
        Assert.Equal(revision + 1, body.GetProperty("revision").GetInt32());
        Assert.Equal(["README.md", "src/deep/nested/two.tsx", "src/one.ts"], Paths(body));
        Assert.Equal(["empty"], body.GetProperty("folders").EnumerateArray().Select(f => f.GetString()).ToArray());

        var removed = await DataAsync(await SaveAsync(owner, body, revision + 1, [new { path = "README.md", content = "# Notes" }]));
        Assert.Equal(["README.md"], Paths(removed));
        Assert.Equal(0, removed.GetProperty("folders").GetArrayLength());

        var history = await DataAsync(await owner.GetAsync($"/api/assets/{Uid(asset)}/versions", Ct));
        Assert.Equal(2, history.GetArrayLength());
        var current = await DataAsync(await owner.GetAsync($"/api/assets/{Uid(asset)}/versions/current", Ct));
        Assert.Equal("export const one = 1;", current.GetProperty("files")[0].GetProperty("content").GetString());
    }

    [Fact]
    public async Task A_stale_revision_conflicts_and_an_unchanged_save_is_a_no_op()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetWithFileAsync(owner);
        var workspace = await OpenAsync(owner, asset);
        var revision = workspace.GetProperty("revision").GetInt32();
        object[] files = [new { path = "src/one.ts", content = "export const one = 2;" }];

        Assert.Equal(HttpStatusCode.OK, (await SaveAsync(owner, workspace, revision, files)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await SaveAsync(owner, workspace, revision, files)).StatusCode);

        var same = await DataAsync(await SaveAsync(owner, workspace, revision + 1, files));
        Assert.Equal(revision + 1, same.GetProperty("revision").GetInt32());
    }

    [Theory]
    [InlineData("../escape.ts")]
    [InlineData("/abs.ts")]
    [InlineData("C:/drive.ts")]
    [InlineData("a//b.ts")]
    public async Task Bad_paths_are_rejected(string path)
    {
        var owner = await factory.CreateOwnerClientAsync();
        var workspace = await OpenAsync(owner, await CreateAssetWithFileAsync(owner));
        var response = await SaveAsync(owner, workspace, workspace.GetProperty("revision").GetInt32(), [new { path, content = "x" }]);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task A_path_cannot_be_both_a_file_and_a_folder_and_limits_apply()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var workspace = await OpenAsync(owner, await CreateAssetWithFileAsync(owner));
        var revision = workspace.GetProperty("revision").GetInt32();

        Assert.Equal(HttpStatusCode.BadRequest, (await SaveAsync(owner, workspace, revision, [new { path = "a", content = "x" }, new { path = "a/b.ts", content = "y" }])).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await SaveAsync(owner, workspace, revision, [new { path = "a.ts", content = "x" }], ["a.ts"])).StatusCode);

        var tooMany = Enumerable.Range(0, 51).Select(i => (object)new { path = $"f{i}.ts", content = "x" }).ToArray();
        Assert.Equal(HttpStatusCode.BadRequest, (await SaveAsync(owner, workspace, revision, tooMany)).StatusCode);
        var tooBig = new string('x', (256 * 1024) + 1);
        Assert.Equal(HttpStatusCode.BadRequest, (await SaveAsync(owner, workspace, revision, [new { path = "big.ts", content = tooBig }])).StatusCode);
        var folders = Enumerable.Range(0, 101).Select(i => $"d{i}").ToArray();
        Assert.Equal(HttpStatusCode.BadRequest, (await SaveAsync(owner, workspace, revision, [], folders)).StatusCode);
    }

    [Fact]
    public async Task The_session_round_trips_without_audit_rows_and_drops_unknown_tabs()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetWithFileAsync(owner);
        var workspace = await OpenAsync(owner, asset);
        var saved = await DataAsync(await SaveAsync(owner, workspace, workspace.GetProperty("revision").GetInt32(),
            [new { path = "src/one.ts", content = "1" }, new { path = "src/two.ts", content = "2" }]));
        var url = $"/api/workspaces/{Uid(workspace)}/session";
        var layout = new { columns = new[] { 20, 50, 30 }, bottom = 25, collapsed = new[] { "preview" } };
        var settings = new { fontSize = 15, tabSize = 4, wordWrap = true, minimap = false };

        Assert.Equal(HttpStatusCode.OK, (await owner.PutAsJsonAsync(url, new { openTabs = FirstTabs, activeFilePath = "src/one.ts", layout, settings }, Ct)).StatusCode);
        var second = await owner.PutAsJsonAsync(url, new { openTabs = SecondTabs, activeFilePath = "src/two.ts", layout, settings }, Ct);
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);

        var reopened = await OpenAsync(owner, asset);
        var session = reopened.GetProperty("session");
        Assert.Equal(["src/two.ts", "src/one.ts"], session.GetProperty("openTabs").EnumerateArray().Select(t => t.GetString()).ToArray());
        Assert.Equal("src/two.ts", session.GetProperty("activeFilePath").GetString());
        Assert.Equal(25, session.GetProperty("layout").GetProperty("bottom").GetInt32());
        Assert.Equal(15, reopened.GetProperty("settings").GetProperty("fontSize").GetInt32());
        Assert.Equal(saved.GetProperty("revision").GetInt32(), reopened.GetProperty("revision").GetInt32());

        using var scope = factory.Services.CreateScope();
        var logs = await scope.ServiceProvider.GetRequiredService<IDbContextFactory<LogsDbContext>>().CreateDbContextAsync(Ct);
        Assert.Equal(1, await logs.AuditLogs.CountAsync(l => l.EntityName == "WorkspaceSession", Ct));
        var workspaceUid = Guid.Parse(Uid(workspace));
        Assert.Equal(2, await logs.AuditLogs.CountAsync(l => l.EntityName == "EditorWorkspace" && l.EntityUid == workspaceUid, Ct));

        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PutAsJsonAsync(url, new { openTabs = Array.Empty<string>(), layout = NotAnObject }, Ct)).StatusCode);
    }

    [Fact]
    public async Task Reset_copies_the_newer_current_version()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetWithFileAsync(owner);
        var workspace = await OpenAsync(owner, asset);
        await SaveAsync(owner, workspace, workspace.GetProperty("revision").GetInt32(), [new { path = "draft.ts", content = "draft" }], ["keep"]);
        var newer = await owner.PostAsJsonAsync(
            $"/api/assets/{Uid(asset)}/versions",
            new { bump = "minor", baseVersion = "1.0.1", changeDescription = "Newer", files = new[] { new { path = "src/one.ts", content = "export const one = 3;" } } },
            Ct);
        Assert.Equal(HttpStatusCode.Created, newer.StatusCode);

        var stale = await DataAsync(await owner.GetAsync($"/api/workspaces/{Uid(workspace)}", Ct));
        Assert.Equal("1.0.1", stale.GetProperty("baseVersion").GetString());
        Assert.Equal("1.1.0", stale.GetProperty("currentVersion").GetString());

        var reset = await DataAsync(await owner.PostAsync($"/api/workspaces/{Uid(workspace)}/reset", null, Ct));
        Assert.Equal("1.1.0", reset.GetProperty("baseVersion").GetString());
        Assert.Equal(["src/one.ts"], Paths(reset));
        Assert.Equal("export const one = 3;", reset.GetProperty("files")[0].GetProperty("content").GetString());
        Assert.Equal(0, reset.GetProperty("folders").GetArrayLength());
        Assert.True(reset.GetProperty("revision").GetInt32() > stale.GetProperty("revision").GetInt32());
    }

    [Fact]
    public async Task Draft_content_is_redacted_in_the_audit_trail()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var workspace = await OpenAsync(owner, await CreateAssetWithFileAsync(owner));
        await SaveAsync(owner, workspace, workspace.GetProperty("revision").GetInt32(), [new { path = "marker.ts", content = "const draftMarker = 7;" }]);

        using var scope = factory.Services.CreateScope();
        var logs = await scope.ServiceProvider.GetRequiredService<IDbContextFactory<LogsDbContext>>().CreateDbContextAsync(Ct);
        var rows = await logs.AuditLogs.Where(l => l.EntityName == "WorkspaceFile").ToListAsync(Ct);
        Assert.NotEmpty(rows);
        Assert.All(rows, r => Assert.DoesNotContain("draftMarker", (r.NewData ?? string.Empty) + r.OldData, StringComparison.Ordinal));
    }
}
