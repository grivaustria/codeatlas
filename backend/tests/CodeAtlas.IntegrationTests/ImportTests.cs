using System.IO.Compression;
using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 7 import (D-43…D-45): preview without writes, confirm all or nothing, hostile uploads rejected.</summary>
public sealed class ImportTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Web = new(JsonSerializerDefaults.Web);

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static string Unique(string prefix) => prefix + Guid.NewGuid().ToString("N")[..8];

    internal static MultipartFormDataContent Form(IEnumerable<(string Name, byte[] Content)> files, object? choices = null)
    {
        var form = new MultipartFormDataContent();
        foreach (var (name, content) in files)
        {
            var part = new ByteArrayContent(content);
            part.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
            form.Add(part, "files", name);
        }

        if (choices is not null)
        {
            form.Add(new StringContent(JsonSerializer.Serialize(choices, Web)), "choices");
        }

        return form;
    }

    internal static byte[] Zip(params (string Path, string Content)[] entries)
    {
        using var stream = new MemoryStream();
        using (var archive = new ZipArchive(stream, ZipArchiveMode.Create, leaveOpen: true))
        {
            foreach (var (path, content) in entries)
            {
                using var writer = archive.CreateEntry(path).Open();
                writer.Write(Encoding.UTF8.GetBytes(content));
            }
        }

        return stream.ToArray();
    }

    internal static async Task<JsonElement> PreviewAsync(HttpClient owner, params (string Name, byte[] Content)[] files)
    {
        var response = await owner.PostAsync("/api/imports/preview", Form(files), Ct);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.ReadEnvelopeAsync()).GetProperty("data");
    }

    /// <summary>Choices that accept every candidate as previewed.</summary>
    internal static object AcceptAll(JsonElement preview) => new
    {
        items = preview.GetProperty("candidates").EnumerateArray().Select(c => new
        {
            index = c.GetProperty("index").GetInt32(),
            fingerprint = c.GetProperty("fingerprint").GetString(),
            name = c.GetProperty("name").GetString(),
            summary = c.GetProperty("summary").GetString(),
            typeCode = c.GetProperty("typeCode").GetString(),
            technologyCode = c.GetProperty("technologyCode").GetString(),
            categoryUid = (string?)null,
            visibility = c.GetProperty("visibility").GetString(),
            licenseCode = TestLicense.CodeFor(c.GetProperty("visibility").GetString()),
            copyrightHolder = TestLicense.Holder,
            copyrightYear = TestLicense.Year,
        }).ToArray(),
    };

    private static string Manifest(string name, string type = "helper", string tag = "imported") => JsonSerializer.Serialize(new
    {
        format = "codeatlas-asset",
        formatVersion = 1,
        name,
        summary = "From an export",
        type,
        technology = "typescript",
        visibility = "Private",
        tags = new[] { tag },
        dependencies = new[] { new { kind = "npm", packageName = "left-pad", versionRange = "^1.3.0" } },
        examples = new[] { new { title = "Basic", sampleCode = "formatBytes(1024)" } },
    });

    [Fact]
    public async Task Previewing_loose_files_reports_a_candidate_and_writes_nothing()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var stem = Unique("use-counter-");
        var preview = await PreviewAsync(
            owner,
            (stem + ".ts", "export function useCounter() { return 1; }"u8.ToArray()),
            ("logo.png", [0x89, 0x50, 0x4E, 0x47]));

        var candidate = Assert.Single(preview.GetProperty("candidates").EnumerateArray());
        Assert.Equal("hook", candidate.GetProperty("typeCode").GetString());
        Assert.Equal("typescript", candidate.GetProperty("technologyCode").GetString());
        Assert.Equal(64, candidate.GetProperty("fingerprint").GetString()!.Length);
        Assert.Empty(candidate.GetProperty("errors").EnumerateArray());
        Assert.Contains(preview.GetProperty("warnings").EnumerateArray(), w => w.GetString()!.StartsWith("logo.png", StringComparison.Ordinal));

        var slug = candidate.GetProperty("suggestedSlug").GetString();
        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync("/api/assets/" + slug, Ct)).StatusCode);
    }

    [Fact]
    public async Task Confirming_registers_every_chosen_asset_at_1_0_0_with_its_content()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var first = Unique("Bytes ");
        var second = Unique("Dates ");
        var zip = Zip(
            ("a/codeatlas.json", Manifest(first)),
            ("a/files/src/format-bytes.ts", "export const formatBytes = (n: number) => n + ' B';"),
            ("a/docs/overview.md", "# Format bytes"),
            ("b/codeatlas.json", Manifest(second)),
            ("b/files/format-date.ts", "export const formatDate = () => '';"),
            ("stray.ts", "export {};"));
        var preview = await PreviewAsync(owner, ("collection.zip", zip));
        Assert.Equal(2, preview.GetProperty("candidates").GetArrayLength());
        Assert.Contains(preview.GetProperty("warnings").EnumerateArray(), w => w.GetString()!.StartsWith("stray.ts", StringComparison.Ordinal));

        var response = await owner.PostAsync("/api/imports", Form([("collection.zip", zip)], AcceptAll(preview)), Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var imported = (await response.ReadEnvelopeAsync()).GetProperty("data").GetProperty("assets").EnumerateArray().ToList();
        Assert.Equal(2, imported.Count);
        Assert.All(imported, a => Assert.Equal("1.0.0", a.GetProperty("version").GetString()));

        var uid = imported[0].GetProperty("uid").GetString();
        var version = (await (await owner.GetAsync($"/api/assets/{uid}/versions/current", Ct)).ReadEnvelopeAsync()).GetProperty("data");
        Assert.Equal("Imported", version.GetProperty("changeDescription").GetString());
        Assert.Equal("src/format-bytes.ts", version.GetProperty("files")[0].GetProperty("path").GetString());
        Assert.Equal("overview", version.GetProperty("docs")[0].GetProperty("section").GetString());
        Assert.Equal("left-pad", version.GetProperty("dependencies")[0].GetProperty("packageName").GetString());
        Assert.Equal("Basic", version.GetProperty("examples")[0].GetProperty("title").GetString());

        var asset = (await (await owner.GetAsync($"/api/assets/{uid}", Ct)).ReadEnvelopeAsync()).GetProperty("data");
        Assert.Equal(first, asset.GetProperty("name").GetString());
        Assert.Contains(asset.GetProperty("tags").EnumerateArray(), t => t.GetProperty("slug").GetString() == "imported");
    }

    [Fact]
    public async Task One_bad_choice_rolls_back_the_whole_import()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var zip = Zip(
            ("a/codeatlas.json", Manifest(Unique("Rollback a "))),
            ("a/files/a.ts", "export const a = 1;"),
            ("b/codeatlas.json", Manifest(Unique("Rollback b "))),
            ("b/files/b.ts", "export const b = 1;"));
        var preview = await PreviewAsync(owner, ("two.zip", zip));
        var candidates = preview.GetProperty("candidates").EnumerateArray().ToList();
        var choices = new
        {
            items = candidates.Select(c => new
            {
                index = c.GetProperty("index").GetInt32(),
                fingerprint = c.GetProperty("fingerprint").GetString(),
                name = c.GetProperty("name").GetString(),
                summary = "x",
                typeCode = c.GetProperty("index").GetInt32() == 1 ? "no-such-type" : "helper",
                technologyCode = (string?)null,
                categoryUid = (string?)null,
                visibility = "Private",
            }).ToArray(),
        };

        var response = await owner.PostAsync("/api/imports", Form([("two.zip", zip)], choices), Ct);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var firstSlug = candidates[0].GetProperty("suggestedSlug").GetString();
        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync("/api/assets/" + firstSlug, Ct)).StatusCode);
    }

    [Fact]
    public async Task A_changed_upload_no_longer_matches_its_preview()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var name = Unique("changed-") + ".ts";
        var preview = await PreviewAsync(owner, (name, "export const a = 1;"u8.ToArray()));

        var response = await owner.PostAsync("/api/imports", Form([(name, "export const a = 2;"u8.ToArray())], AcceptAll(preview)), Ct);
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Theory]
    [InlineData("../escape.ts")]
    [InlineData("C:/escape.ts")]
    [InlineData("nested/inner.zip")]
    public async Task A_hostile_zip_is_rejected(string path)
    {
        var owner = await factory.CreateOwnerClientAsync();
        var response = await owner.PostAsync("/api/imports/preview", Form([("hostile.zip", Zip(("ok.ts", "x"), (path, "y")))]), Ct);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var envelope = await response.ReadEnvelopeAsync();
        Assert.Equal("VALIDATION_ERROR", envelope.ErrorType());
        Assert.StartsWith("The archive was rejected", envelope.GetProperty("error").GetProperty("message").GetString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task An_upload_over_the_limit_is_413()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var response = await owner.PostAsync("/api/imports/preview", Form([("big.zip", new byte[(11 * 1024 * 1024)])]), Ct);
        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
    }

    [Fact]
    public async Task Visitors_cannot_import()
    {
        var visitor = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await visitor.PostAsync("/api/imports/preview", Form([("a.ts", "x"u8.ToArray())]), Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await visitor.PostAsync("/api/imports", Form([("a.ts", "x"u8.ToArray())], new { items = Array.Empty<object>() }), Ct)).StatusCode);
    }
}
