using System.Formats.Tar;
using System.IO.Compression;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 7 export (D-46): the import format, visibility as for reads, and a lossless round trip.</summary>
public sealed class ExportTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly string[] Tags = ["export-test"];

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static string Unique(string prefix) => prefix + Guid.NewGuid().ToString("N")[..8];

    private static string Manifest(string name, string visibility) => JsonSerializer.Serialize(new
    {
        format = "codeatlas-asset",
        name,
        summary = "Round trip",
        type = "component",
        technology = "react",
        visibility,
        tags = Tags,
        dependencies = new[] { new { kind = "npm", packageName = "clsx", versionRange = "^2.1.0" } },
        properties = new object[] { new { name = "title", label = "Title", kind = "string", schema = new { maxLength = 40 }, defaultValue = "Hello", isRequired = true } },
        examples = new[] { new { title = "Basic", description = "Plain use", sampleCode = "<Card />", inputJson = "{\"a\":1}" } },
    });

    /// <summary>Imports one asset from a manifest ZIP; returns its uid, slug and the previewed fingerprint.</summary>
    private static async Task<(string Uid, string Slug, string Fingerprint)> ImportAsync(HttpClient owner, string visibility = "Private")
    {
        var zip = ImportTests.Zip(
            ("codeatlas.json", Manifest(Unique("Card "), visibility)),
            ("files/src/card.tsx", "export function Card() { return null; }"),
            ("files/preview.tsx", "export default () => null;"),
            ("docs/overview.md", "# Card"),
            ("docs/usage.md", "Use it."));
        var preview = await ImportTests.PreviewAsync(owner, ("card.zip", zip));
        var response = await owner.PostAsync("/api/imports", ImportTests.Form([("card.zip", zip)], ImportTests.AcceptAll(preview)), Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var asset = (await response.ReadEnvelopeAsync()).GetProperty("data").GetProperty("assets")[0];
        return (asset.GetProperty("uid").GetString()!, asset.GetProperty("slug").GetString()!, preview.GetProperty("candidates")[0].GetProperty("fingerprint").GetString()!);
    }

    private static async Task<List<string>> EntriesAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/zip", response.Content.Headers.ContentType?.MediaType);
        using var archive = new ZipArchive(new MemoryStream(await response.Content.ReadAsByteArrayAsync(Ct)));
        return archive.Entries.Select(e => e.FullName).OrderBy(n => n, StringComparer.Ordinal).ToList();
    }

    [Fact]
    public async Task Exporting_and_importing_again_gives_the_same_snapshot()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var (uid, slug, fingerprint) = await ImportAsync(owner);

        var response = await owner.GetAsync($"/api/assets/{uid}/versions/current/export", Ct);
        Assert.Equal($"{slug}-1.0.0.zip", response.Content.Headers.ContentDisposition?.FileName?.Trim('"'));
        var bytes = await response.Content.ReadAsByteArrayAsync(Ct);
        using (var archive = new ZipArchive(new MemoryStream(bytes)))
        {
            Assert.Equal(
                ["LICENSE", "codeatlas.json", "docs/overview.md", "docs/usage.md", "files/preview.tsx", "files/src/card.tsx"],
                archive.Entries.Select(e => e.FullName).OrderBy(n => n, StringComparer.Ordinal));
        }

        var again = await ImportTests.PreviewAsync(owner, ($"{slug}.zip", bytes));
        var candidate = Assert.Single(again.GetProperty("candidates").EnumerateArray());
        // The LICENSE an export writes is part of the asset: importing it back gives no "skipped" warning.
        Assert.DoesNotContain(again.GetProperty("warnings").EnumerateArray(), w => w.GetString()!.Contains("LICENSE", StringComparison.Ordinal));
        Assert.Equal(fingerprint, candidate.GetProperty("fingerprint").GetString());
        Assert.Equal("component", candidate.GetProperty("typeCode").GetString());
        Assert.Contains("export-test", candidate.GetProperty("tags").EnumerateArray().Select(t => t.GetString()));
        Assert.True(candidate.GetProperty("slugTaken").GetBoolean());
    }

    [Fact]
    public async Task The_docs_part_holds_only_the_documentation_and_its_licence()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var (uid, _, _) = await ImportAsync(owner);
        Assert.Equal(["LICENSE", "docs/overview.md", "docs/usage.md"], await EntriesAsync(await owner.GetAsync($"/api/assets/{uid}/versions/1.0.0/export?part=docs", Ct)));
        Assert.Equal(HttpStatusCode.BadRequest, (await owner.GetAsync($"/api/assets/{uid}/versions/1.0.0/export?part=secrets", Ct)).StatusCode);
    }

    [Fact]
    public async Task A_licensed_asset_exports_its_notice_and_full_licence_text()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var (uid, _, _) = await ImportAsync(owner);
        var update = await owner.PutAsJsonAsync($"/api/assets/{uid}", new
        {
            name = Unique("Licensed card"),
            summary = "summary",
            typeCode = "component",
            technologyCode = "react",
            visibility = "Public",
            licenseCode = "mit",
            copyrightHolder = "Example Holder",
            copyrightYear = 2025,
        }, Ct);
        Assert.Equal(HttpStatusCode.OK, update.StatusCode);

        var bytes = await (await factory.CreateClient().GetAsync($"/api/assets/{uid}/versions/current/export", Ct)).Content.ReadAsByteArrayAsync(Ct);
        using var archive = new ZipArchive(new MemoryStream(bytes));
        using var reader = new StreamReader(archive.GetEntry("LICENSE")!.Open());
        var license = await reader.ReadToEndAsync(Ct);
        Assert.StartsWith("MIT License\n\nCopyright (c) 2025 Example Holder\n", license, StringComparison.Ordinal);
        Assert.Contains("Permission is hereby granted, free of charge", license, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Visitors_export_public_versions_only()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var (privateUid, _, _) = await ImportAsync(owner);
        var (publicUid, _, _) = await ImportAsync(owner, "Public");
        var visitor = factory.CreateClient();

        Assert.Equal(HttpStatusCode.NotFound, (await visitor.GetAsync($"/api/assets/{privateUid}/versions/current/export", Ct)).StatusCode);
        Assert.Contains("codeatlas.json", await EntriesAsync(await visitor.GetAsync($"/api/assets/{publicUid}/versions/current/export", Ct)));
    }

    [Fact]
    public async Task The_workspace_export_holds_the_saved_files_for_the_owner_only()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var (uid, slug, _) = await ImportAsync(owner);
        var workspace = (await (await owner.PostAsync($"/api/assets/{uid}/workspace", null, Ct)).ReadEnvelopeAsync()).GetProperty("data");
        var workspaceUid = workspace.GetProperty("uid").GetString();

        var response = await owner.GetAsync($"/api/workspaces/{workspaceUid}/export", Ct);
        Assert.Equal($"{slug}-workspace.zip", response.Content.Headers.ContentDisposition?.FileName?.Trim('"'));
        Assert.Equal(["preview.tsx", "src/card.tsx"], await EntriesAsync(response));
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClient().GetAsync($"/api/workspaces/{workspaceUid}/export", Ct)).StatusCode);
    }

    [Fact]
    public async Task A_collection_has_one_folder_per_asset_and_is_owner_only()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var (first, firstSlug, _) = await ImportAsync(owner);
        var (second, secondSlug, _) = await ImportAsync(owner);

        var entries = await EntriesAsync(await owner.PostAsJsonAsync("/api/exports/assets", new { uids = new[] { first, second } }, Ct));
        Assert.Contains($"{firstSlug}/codeatlas.json", entries);
        Assert.Contains($"{secondSlug}/files/src/card.tsx", entries);

        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PostAsJsonAsync("/api/exports/assets", new { uids = Array.Empty<string>() }, Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClient().PostAsJsonAsync("/api/exports/assets", new { uids = new[] { first } }, Ct)).StatusCode);
    }

    [Fact]
    public async Task A_component_downloads_as_an_npm_package_with_the_same_visibility_as_reads()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var (privateUid, privateSlug, _) = await ImportAsync(owner);
        var (publicUid, _, _) = await ImportAsync(owner, "Public");

        var response = await owner.GetAsync($"/api/assets/{privateUid}/versions/current/npm-package", Ct);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/gzip", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal($"codeatlas-{privateSlug}-1.0.0.tgz", response.Content.Headers.ContentDisposition?.FileName?.Trim('"'));
        var names = new List<string>();
        using (var gzip = new GZipStream(new MemoryStream(await response.Content.ReadAsByteArrayAsync(Ct)), CompressionMode.Decompress))
        using (var reader = new TarReader(gzip))
        {
            while (reader.GetNextEntry() is { } entry)
            {
                names.Add(entry.Name);
            }
        }

        Assert.Equal(["package/package.json", "package/README.md", "package/LICENSE", "package/src/card.tsx"], names);

        var visitor = factory.CreateClient();
        Assert.Equal(HttpStatusCode.NotFound, (await visitor.GetAsync($"/api/assets/{privateUid}/versions/current/npm-package", Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await visitor.GetAsync($"/api/assets/{publicUid}/versions/current/npm-package", Ct)).StatusCode);
    }

    [Fact]
    public async Task A_snippet_is_not_an_npm_package()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var preview = await ImportTests.PreviewAsync(owner, ("query.sql", "select 1;"u8.ToArray()));
        var imported = await owner.PostAsync("/api/imports", ImportTests.Form([("query.sql", "select 1;"u8.ToArray())], ImportTests.AcceptAll(preview)), Ct);
        var uid = (await imported.ReadEnvelopeAsync()).GetProperty("data").GetProperty("assets")[0].GetProperty("uid").GetString();

        var response = await owner.GetAsync($"/api/assets/{uid}/versions/current/npm-package", Ct);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("VALIDATION_ERROR", (await response.ReadEnvelopeAsync()).ErrorType());
    }
}
