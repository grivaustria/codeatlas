using System.Net.Http.Json;
using System.Text.Json;
using CodeAtlas.Application.Features.Seeding;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.IntegrationTests;

/// <summary>The content seeder (FR-LIB-09, D-17): imports a seed folder once, Private, with version 1.0.0.</summary>
public sealed class SeedTests
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static string FixturePath => Path.Combine(AppContext.BaseDirectory, "SeedFixture");

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    [Fact]
    public async Task A_seed_folder_is_imported_private_with_content_and_only_once()
    {
        using var factory = new ApiFactory { SeedContentPath = FixturePath };
        var owner = await factory.CreateOwnerClientAsync();

        var helper = await DataAsync(await owner.GetAsync("/api/assets/fixture-format-bytes", Ct));
        Assert.Equal("Private", helper.GetProperty("visibility").GetString());
        Assert.Equal("1.0.0", helper.GetProperty("currentVersion").GetString());
        Assert.Equal("Fixture formatting", helper.GetProperty("category").GetProperty("name").GetString());
        Assert.Equal(2, helper.GetProperty("tags").GetArrayLength());

        var version = await DataAsync(await owner.GetAsync("/api/assets/" + helper.GetProperty("uid").GetString() + "/versions/current", Ct));
        Assert.Equal("src/format-bytes.ts", Assert.Single(version.GetProperty("files").EnumerateArray()).GetProperty("path").GetString());
        Assert.Equal(["overview", "api"], version.GetProperty("docs").EnumerateArray().Select(d => d.GetProperty("section").GetString()));
        Assert.Equal("[1536]", version.GetProperty("examples")[0].GetProperty("inputJson").GetString());
        Assert.StartsWith("Imported from the seed library", version.GetProperty("changeDescription").GetString(), StringComparison.Ordinal);

        var badge = await DataAsync(await owner.GetAsync("/api/assets/fixture-byte-badge", Ct));
        var badgeVersion = await DataAsync(await owner.GetAsync("/api/assets/" + badge.GetProperty("uid").GetString() + "/versions/current", Ct));
        var assetDependency = badgeVersion.GetProperty("dependencies").EnumerateArray().Single(d => d.GetProperty("kind").GetString() == "asset");
        Assert.Equal("fixture-format-bytes", assetDependency.GetProperty("asset").GetProperty("slug").GetString());

        // Dependencies resolve across levels whatever the folder order (size label → byte badge → format bytes).
        var label = await DataAsync(await owner.GetAsync("/api/assets/fixture-a-size-label", Ct));
        Assert.Equal("1.0.0", label.GetProperty("currentVersion").GetString());

        Assert.Equal(0, (await DataAsync(await factory.CreateClient().GetAsync("/api/assets?search=fixture", Ct))).GetArrayLength());

        // A second run (e.g. the next `migrate`) creates nothing and leaves the owner's edits alone.
        var edit = new { name = "Fixture format bytes", summary = "Edited by the owner.", typeCode = "helper", technologyCode = "typescript", visibility = "Public", licenseCode = TestLicense.Code, copyrightHolder = TestLicense.Holder, copyrightYear = TestLicense.Year };
        await owner.PutAsJsonAsync("/api/assets/" + helper.GetProperty("uid").GetString(), edit, Ct);
        using var scope = factory.Services.CreateScope();
        Assert.Equal(0, await scope.ServiceProvider.GetRequiredService<ContentSeeder>().ImportAsync(Ct));
        var after = await DataAsync(await owner.GetAsync("/api/assets/fixture-format-bytes", Ct));
        Assert.Equal("Edited by the owner.", after.GetProperty("summary").GetString());
    }

    [Fact]
    public async Task The_real_seed_library_is_valid_and_loads_completely()
    {
        var seedPath = Path.Combine(RepoRoot(), "seed");
        var assetsPath = Path.Combine(seedPath, "assets");
        Assert.SkipUnless(Directory.Exists(assetsPath), "The seed library has no assets folder yet.");
        var expected = Directory.GetDirectories(assetsPath).Length;

        // Startup runs the seeder; any invalid seed asset fails startup with its slug in the message.
        using var factory = new ApiFactory { SeedContentPath = seedPath };
        var owner = await factory.CreateOwnerClientAsync();
        var response = await owner.GetAsync("/api/assets?pageSize=1", Ct);
        var total = (await response.ReadEnvelopeAsync()).GetProperty("meta").GetProperty("totalCount").GetInt32();
        Assert.Equal(expected, total);
        var anon = await factory.CreateClient().GetAsync("/api/assets?pageSize=1", Ct);
        Assert.Equal(0, (await anon.ReadEnvelopeAsync()).GetProperty("meta").GetProperty("totalCount").GetInt32());
    }

    private static string RepoRoot()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "backend", "CodeAtlas.slnx")))
        {
            directory = directory.Parent;
        }

        return directory?.FullName ?? throw new InvalidOperationException("Repository root not found.");
    }
}
