using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CodeAtlas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 2 versions: 1.0.0 on register, immutable snapshots, conflicts, visibility, audit redaction.</summary>
public sealed class VersionTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    private static async Task<JsonElement> CreateAssetAsync(HttpClient owner, string visibility = "Private")
    {
        var name = "Versioned " + Guid.NewGuid().ToString("N")[..8];
        var response = await owner.PostAsJsonAsync("/api/assets", new { name, summary = "s", typeCode = "helper", technologyCode = "typescript", visibility, licenseCode = TestLicense.CodeFor(visibility), copyrightHolder = TestLicense.Holder, copyrightYear = TestLicense.Year }, Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await DataAsync(response);
    }

    private static object Body(string bump, string? baseVersion, string content, string? description = null, object[]? dependencies = null) => new
    {
        bump,
        baseVersion,
        changeDescription = description ?? "Change",
        files = new[] { new { path = "src/format-bytes.ts", content }, new { path = "src/format-bytes.test.ts", content = "// test" } },
        docs = new[] { new { section = "overview", markdown = "# Format bytes\n\nTurns 1024 into **1 KB**." }, new { section = "api", markdown = "`formatBytes(n: number): string`" } },
        examples = new[] { new { title = "Kilobytes", sampleCode = "formatBytes(1024)", inputJson = "[1024]", expectedOutputJson = "\"1 KB\"" } },
        dependencies = dependencies ?? [new { kind = "npm", packageName = "clsx", versionRange = "^2.1.0" }],
    };

    private static Task<HttpResponseMessage> SaveAsync(HttpClient owner, JsonElement asset, object body) =>
        owner.PostAsJsonAsync("/api/assets/" + asset.GetProperty("uid").GetString() + "/versions", body, Ct);

    [Fact]
    public async Task Registering_an_asset_creates_version_1_0_0()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner);
        Assert.Equal("1.0.0", asset.GetProperty("currentVersion").GetString());

        var history = await DataAsync(await owner.GetAsync("/api/assets/" + asset.GetProperty("uid").GetString() + "/versions", Ct));
        var only = Assert.Single(history.EnumerateArray());
        Assert.Equal("Registered", only.GetProperty("changeDescription").GetString());
        Assert.True(only.GetProperty("isCurrent").GetBoolean());
    }

    [Fact]
    public async Task Each_save_creates_a_new_version_and_never_changes_old_ones()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner);
        var uid = asset.GetProperty("uid").GetString();

        var first = await SaveAsync(owner, asset, Body("patch", "1.0.0", "export const v = 1;", "Add the helper"));
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        var v101 = await DataAsync(first);
        Assert.Equal("1.0.1", v101.GetProperty("version").GetString());
        Assert.Equal(2, v101.GetProperty("files").GetArrayLength());
        Assert.Equal("typescript", v101.GetProperty("files")[0].GetProperty("language").GetString());
        Assert.Equal(["overview", "api"], v101.GetProperty("docs").EnumerateArray().Select(d => d.GetProperty("section").GetString()));
        Assert.Equal("[1024]", v101.GetProperty("examples")[0].GetProperty("inputJson").GetString());

        Assert.Equal("1.1.0", (await DataAsync(await SaveAsync(owner, asset, Body("minor", "1.0.1", "export const v = 2;")))).GetProperty("version").GetString());
        Assert.Equal("2.0.0", (await DataAsync(await SaveAsync(owner, asset, Body("major", "1.1.0", "export const v = 3;")))).GetProperty("version").GetString());

        var old = await DataAsync(await owner.GetAsync($"/api/assets/{uid}/versions/1.0.1", Ct));
        Assert.Equal("export const v = 1;", old.GetProperty("files").EnumerateArray().Single(f => f.GetProperty("path").GetString() == "src/format-bytes.ts").GetProperty("content").GetString());
        Assert.False(old.GetProperty("isCurrent").GetBoolean());

        var current = await DataAsync(await owner.GetAsync($"/api/assets/{uid}/versions/current", Ct));
        Assert.Equal("2.0.0", current.GetProperty("version").GetString());
        var history = await DataAsync(await owner.GetAsync($"/api/assets/{uid}/versions", Ct));
        Assert.Equal(["2.0.0", "1.1.0", "1.0.1", "1.0.0"], history.EnumerateArray().Select(v => v.GetProperty("version").GetString()));
        Assert.Equal("2.0.0", (await DataAsync(await owner.GetAsync("/api/assets/" + uid, Ct))).GetProperty("currentVersion").GetString());
    }

    [Fact]
    public async Task A_stale_base_version_is_a_conflict_and_an_unchanged_save_is_rejected()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner);
        await SaveAsync(owner, asset, Body("patch", "1.0.0", "a"));

        var stale = await SaveAsync(owner, asset, Body("patch", "1.0.0", "b"));
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        Assert.Equal("CONFLICT", (await stale.ReadEnvelopeAsync()).ErrorType());

        var same = await SaveAsync(owner, asset, Body("patch", "1.0.1", "a"));
        Assert.Equal(HttpStatusCode.BadRequest, same.StatusCode);
        Assert.Contains("Nothing changed", (await same.ReadEnvelopeAsync()).GetProperty("error").GetProperty("message").GetString(), StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("../escape.ts")]
    [InlineData("C:/Windows/evil.ts")]
    [InlineData("/abs.ts")]
    public async Task Unsafe_paths_are_rejected(string path)
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner);
        var response = await SaveAsync(owner, asset, new { bump = "patch", baseVersion = "1.0.0", changeDescription = "Unsafe path", files = new[] { new { path, content = "x" } } });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("VALIDATION_ERROR", (await response.ReadEnvelopeAsync()).ErrorType());
    }

    [Fact]
    public async Task Saving_requires_the_owner()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner, "Public");
        var response = await SaveAsync(factory.CreateClient(), asset, Body("patch", "1.0.0", "x"));
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Visitors_read_public_versions_only_and_never_private_dependencies()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var hidden = await CreateAssetAsync(owner, "Private");
        var shown = await CreateAssetAsync(owner, "Public");
        var dependencies = new object[]
        {
            new { kind = "asset", dependsOnAssetUid = hidden.GetProperty("uid").GetGuid() },
            new { kind = "npm", packageName = "react", versionRange = "^19.0.0" },
        };
        Assert.Equal(HttpStatusCode.Created, (await SaveAsync(owner, shown, Body("minor", "1.0.0", "x", dependencies: dependencies))).StatusCode);

        var anon = factory.CreateClient();
        var current = await DataAsync(await anon.GetAsync("/api/assets/" + shown.GetProperty("uid").GetString() + "/versions/current", Ct));
        var kinds = current.GetProperty("dependencies").EnumerateArray().Select(d => d.GetProperty("kind").GetString()).ToList();
        Assert.Equal(["npm"], kinds);
        var ownerView = await DataAsync(await owner.GetAsync("/api/assets/" + shown.GetProperty("uid").GetString() + "/versions/current", Ct));
        Assert.Equal(2, ownerView.GetProperty("dependencies").GetArrayLength());

        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync("/api/assets/" + hidden.GetProperty("uid").GetString() + "/versions", Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync("/api/assets/" + hidden.GetProperty("uid").GetString() + "/versions/1.0.0", Ct)).StatusCode);
    }

    [Fact]
    public async Task An_asset_cannot_depend_on_itself()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner);
        var self = new object[] { new { kind = "asset", dependsOnAssetUid = asset.GetProperty("uid").GetGuid() } };
        Assert.Equal(HttpStatusCode.BadRequest, (await SaveAsync(owner, asset, Body("patch", "1.0.0", "x", dependencies: self))).StatusCode);
    }

    [Fact]
    public async Task The_documentation_filter_finds_assets_with_docs()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var documented = await CreateAssetAsync(owner);
        var bare = await CreateAssetAsync(owner);
        await SaveAsync(owner, documented, Body("patch", "1.0.0", "x"));

        var list = await DataAsync(await owner.GetAsync("/api/assets?hasDocs=true&pageSize=100", Ct));
        var uids = list.EnumerateArray().Select(a => a.GetProperty("uid").GetString()).ToList();
        Assert.Contains(documented.GetProperty("uid").GetString(), uids);
        Assert.DoesNotContain(bare.GetProperty("uid").GetString(), uids);
    }

    [Fact]
    public async Task Audit_rows_keep_hashes_but_not_file_content()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await CreateAssetAsync(owner);
        const string marker = "const auditMarker = 42;";
        await SaveAsync(owner, asset, Body("patch", "1.0.0", marker));

        using var scope = factory.Services.CreateScope();
        var logs = await scope.ServiceProvider.GetRequiredService<IDbContextFactory<LogsDbContext>>().CreateDbContextAsync(Ct);
        var fileRows = await logs.AuditLogs.Where(l => l.EntityName == "AssetFile").ToListAsync(Ct);
        Assert.NotEmpty(fileRows);
        Assert.All(fileRows, r => Assert.DoesNotContain("auditMarker", r.NewData, StringComparison.Ordinal));
        Assert.Contains(fileRows, r => r.NewData!.Contains("Sha256", StringComparison.Ordinal));
    }
}
