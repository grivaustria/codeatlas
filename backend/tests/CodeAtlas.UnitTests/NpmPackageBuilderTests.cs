using System.Formats.Tar;
using System.IO.Compression;
using System.Text;
using System.Text.Json;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Application.Features.ImportExport;
using CodeAtlas.Application.Features.Versions;

namespace CodeAtlas.UnitTests;

/// <summary>The first-cut npm package (D-50), read back from the tarball.</summary>
public sealed class NpmPackageBuilderTests
{
    private static AssetDto Asset(string type = "component", string? technology = "react") =>
        new(
            Guid.NewGuid(),
            "status-badge",
            "Status badge",
            "A small badge for statuses.",
            "Public",
            new CodeName(type, type),
            null,
            technology is null ? null : new CodeName(technology, technology),
            DateTime.UtcNow,
            null,
            true,
            [new TagRef("ui", "UI")],
            "1.2.0",
            0,
            false,
            null,
            null,
            null);

    private static VersionFileDto File(string path, string content = "export {};") => new(path, "typescript", content, content.Length, string.Empty);

    private static VersionDetailDto Version(IReadOnlyList<VersionFileDto> files, IReadOnlyList<VersionDependencyDto>? dependencies = null) =>
        new(
            "1.2.0",
            "Change",
            DateTime.UtcNow,
            true,
            null,
            files,
            [new VersionDocDto("overview", "Shows a status."), new VersionDocDto("edgeCases", "Unknown statuses are grey.")],
            [],
            dependencies ?? [],
            []);

    private static Dictionary<string, string> Read(byte[] tgz)
    {
        var entries = new Dictionary<string, string>();
        using var gzip = new GZipStream(new MemoryStream(tgz), CompressionMode.Decompress);
        using var reader = new TarReader(gzip);
        while (reader.GetNextEntry() is { } entry)
        {
            Assert.Equal(TarEntryType.RegularFile, entry.EntryType);
            using var text = new StreamReader(entry.DataStream!, Encoding.UTF8);
            entries[entry.Name] = text.ReadToEnd();
        }

        return entries;
    }

    [Fact]
    public void A_component_becomes_a_private_source_package_with_react_as_a_peer()
    {
        var version = Version(
            [File("src/index.ts", "export * from './status-badge';"), File("src/status-badge.tsx"), File("preview.tsx"), File("src/status-badge.test.tsx")],
            [
                new VersionDependencyDto("npm", "clsx", "^2.1.0", null),
                new VersionDependencyDto("npm", "react", "^19.0.0", null),
                new VersionDependencyDto("asset", null, null, new DependencyAssetDto(Guid.NewGuid(), "use-theme", "useTheme")),
            ]);
        var entries = Read(NpmPackageBuilder.Build(Asset(), version));

        Assert.Equal(["package/LICENSE", "package/README.md", "package/package.json", "package/src/index.ts", "package/src/status-badge.tsx"], entries.Keys.Order(StringComparer.Ordinal));
        using var json = JsonDocument.Parse(entries["package/package.json"]);
        var root = json.RootElement;
        Assert.Equal("@codeatlas/status-badge", root.GetProperty("name").GetString());
        // No licence confirmed (legal Phase 3b): npm's UNLICENSED, an all-rights-reserved LICENSE and a README line.
        Assert.Equal("UNLICENSED", root.GetProperty("license").GetString());
        Assert.Contains("All rights reserved.", entries["package/LICENSE"], StringComparison.Ordinal);
        Assert.Contains("## Licence\n\nAll rights reserved: no licence is granted. See LICENSE.", entries["package/README.md"], StringComparison.Ordinal);
        Assert.Equal("1.2.0", root.GetProperty("version").GetString());
        Assert.True(root.GetProperty("private").GetBoolean());
        Assert.Equal("./src/index.ts", root.GetProperty("exports").GetProperty(".").GetString());
        Assert.Equal("./src/index.ts", root.GetProperty("types").GetString());
        Assert.Equal("^2.1.0", root.GetProperty("dependencies").GetProperty("clsx").GetString());
        Assert.False(root.GetProperty("dependencies").TryGetProperty("react", out _));
        Assert.Equal(">=18", root.GetProperty("peerDependencies").GetProperty("react").GetString());
        Assert.Equal("ui", root.GetProperty("keywords")[0].GetString());

        var readme = entries["package/README.md"];
        Assert.Contains("# Status badge", readme, StringComparison.Ordinal);
        Assert.Contains("## Edge cases", readme, StringComparison.Ordinal);
        Assert.Contains("useTheme", readme, StringComparison.Ordinal);
        Assert.Equal("codeatlas-status-badge-1.2.0.tgz", NpmPackageBuilder.FileName(Asset(), version));
    }

    [Fact]
    public void Stored_root_licence_readme_and_package_json_are_kept_beside_the_generated_ones()
    {
        var version = Version([File("index.ts"), File("LICENSE", "UPSTREAM LICENCE"), File("readme.md", "UPSTREAM README"), File("package.json", "{}"), File("docs/LICENSE", "NESTED")]);
        var tar = NpmPackageBuilder.Build(Asset(), version);

        var names = new List<string>();
        using (var gzip = new GZipStream(new MemoryStream(tar), CompressionMode.Decompress))
        using (var reader = new TarReader(gzip))
        {
            while (reader.GetNextEntry() is { } entry)
            {
                names.Add(entry.Name);
            }
        }

        Assert.Equal(names.Count, names.Distinct(StringComparer.OrdinalIgnoreCase).Count());
        var entries = Read(tar);
        Assert.Contains("All rights reserved.", entries["package/LICENSE"], StringComparison.Ordinal);
        Assert.Equal("UPSTREAM LICENCE", entries["package/LICENSE.upstream"]);
        Assert.Equal("UPSTREAM README", entries["package/readme.upstream.md"]);
        Assert.Equal("{}", entries["package/package.upstream.json"]);
        Assert.Equal("NESTED", entries["package/docs/LICENSE"]);
    }

    [Fact]
    public void A_helper_with_one_file_uses_it_as_the_entry_and_has_no_peers()
    {
        var entries = Read(NpmPackageBuilder.Build(Asset("helper", "typescript"), Version([File("format-bytes.ts")])));
        using var json = JsonDocument.Parse(entries["package/package.json"]);
        Assert.Equal("./format-bytes.ts", json.RootElement.GetProperty("main").GetString());
        Assert.False(json.RootElement.TryGetProperty("peerDependencies", out _));
        Assert.False(json.RootElement.TryGetProperty("dependencies", out _));
    }

    [Fact]
    public void The_same_version_always_gives_the_same_bytes()
    {
        var version = Version([File("index.ts"), File("util.ts")]);
        Assert.Equal(NpmPackageBuilder.Build(Asset(), version), NpmPackageBuilder.Build(Asset(), version));
    }

    [Theory]
    [InlineData("snippet", "typescript")]
    [InlineData("component", "csharp")]
    [InlineData("helper", null)]
    public void Other_assets_are_not_packaged(string type, string? technology)
    {
        var problem = Assert.Throws<ApiException>(() => NpmPackageBuilder.Build(Asset(type, technology), Version([File("index.ts")])));
        Assert.StartsWith("Only component, hook and helper assets", problem.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void Several_files_without_an_index_or_no_source_are_explained()
    {
        Assert.Contains("add an index.ts", Assert.Throws<ApiException>(() => NpmPackageBuilder.Build(Asset(), Version([File("a.ts"), File("b.tsx")]))).Message, StringComparison.Ordinal);
        Assert.Contains("no TypeScript", Assert.Throws<ApiException>(() => NpmPackageBuilder.Build(Asset(), Version([File("preview.tsx"), File("styles.css")]))).Message, StringComparison.Ordinal);
    }
}
