using System.Formats.Tar;
using System.IO.Compression;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Application.Features.Licenses;
using CodeAtlas.Application.Features.Versions;
using CodeAtlas.Domain.Assets;

namespace CodeAtlas.Application.Features.ImportExport;

/// <summary>
/// Builds the first-cut npm package of a version (FR-IO-03, D-50, <c>docs/architecture/npm-packages.md</c>): a
/// deterministic gzipped tarball with <c>package/package.json</c>, the TypeScript source and a README. Content is
/// data only; nothing is compiled or run here (D-06).
/// </summary>
public static class NpmPackageBuilder
{
    public const string Scope = "@codeatlas";
    public const string PeerRange = ">=18";

    private static readonly string[] EligibleTypes = ["component", "hook", "helper"];
    private static readonly string[] EligibleTechnologies = ["react", "typescript"];
    private static readonly string[] ReactPackages = ["react", "react-dom"];
    private static readonly string[] EntryCandidates = ["index.ts", "index.tsx", "src/index.ts", "src/index.tsx"];

    /// <summary>Root files the builder writes itself; a stored file with one of these names is kept beside them, renamed.</summary>
    private static readonly string[] GeneratedNames = ["package.json", "README.md", LicenseTexts.FileName];

    /// <summary>The same timestamp `npm pack` writes, so equal content gives equal bytes.</summary>
    private static readonly DateTimeOffset FixedTime = new(1985, 10, 26, 8, 15, 0, TimeSpan.Zero);

    private static readonly JsonSerializerOptions Indented = new() { WriteIndented = true };

    public static string FileName(AssetDto asset, VersionDetailDto version) => "codeatlas-" + asset.Slug + "-" + version.Version + ".tgz";

    public static byte[] Build(AssetDto asset, VersionDetailDto version)
    {
        var files = PackagedFiles(asset, version);
        var entry = Entry(files);
        var react = asset.Technology?.Code == "react" || files.Any(f => f.Path.EndsWith(".tsx", StringComparison.Ordinal));

        using var output = new MemoryStream();
        using (var gzip = new GZipStream(output, CompressionLevel.Optimal, leaveOpen: true))
        using (var tar = new TarWriter(gzip, TarEntryFormat.Pax, leaveOpen: true))
        {
            Add(tar, "package.json", PackageJson(asset, version, files, entry, react));
            Add(tar, "README.md", Readme(asset, version, react));
            Add(tar, LicenseTexts.FileName, LicenseTexts.LicenseFile(asset));
            foreach (var file in files)
            {
                Add(tar, file.Path, file.Content);
            }
        }

        return output.ToArray();
    }

    /// <summary>The source files that go into the package; a 400 saying why when the asset cannot be packaged.</summary>
    internal static List<VersionFileDto> PackagedFiles(AssetDto asset, VersionDetailDto version)
    {
        if (!EligibleTypes.Contains(asset.Type.Code) || asset.Technology is null || !EligibleTechnologies.Contains(asset.Technology.Code))
        {
            throw ApiException.Validation(
                "Only component, hook and helper assets on React or TypeScript become npm packages; this one is a "
                + asset.Type.Name + (asset.Technology is null ? " without a technology." : " on " + asset.Technology.Name + "."));
        }

        var files = version.Files
            .Where(f => f.Path != "preview.tsx" && !f.Path.Contains(".test.", StringComparison.Ordinal) && !f.Path.Contains(".spec.", StringComparison.Ordinal))
            .Select(f => f with { Path = PackagePath(f.Path) })
            .OrderBy(f => f.Path, StringComparer.Ordinal)
            .ToList();
        return files.Any(IsTypeScript)
            ? files
            : throw ApiException.Validation("Version " + version.Version + " has no TypeScript (.ts or .tsx) source to package.");
    }

    /// <summary>
    /// A stored root <c>LICENSE</c>, <c>README.md</c> or <c>package.json</c> (an import keeps upstream licence files)
    /// would be a second tar entry with the same name and, on extraction, replace the generated one. It is kept as
    /// <c>LICENSE.upstream</c>, <c>README.upstream.md</c> or <c>package.upstream.json</c> instead.
    /// </summary>
    internal static string PackagePath(string path)
    {
        var generated = GeneratedNames.FirstOrDefault(name => string.Equals(name, path, StringComparison.OrdinalIgnoreCase));
        if (generated is null)
        {
            return path;
        }

        var dot = path.LastIndexOf('.');
        return dot <= 0 ? path + ".upstream" : path[..dot] + ".upstream" + path[dot..];
    }

    internal static string Entry(IReadOnlyList<VersionFileDto> files)
    {
        var index = EntryCandidates.FirstOrDefault(candidate => files.Any(f => f.Path == candidate));
        if (index is not null)
        {
            return index;
        }

        var sources = files.Where(IsTypeScript).ToList();
        return sources.Count == 1
            ? sources[0].Path
            : throw ApiException.Validation("Several source files and no index.ts: add an index.ts that exports the public API.");
    }

    private static string PackageJson(AssetDto asset, VersionDetailDto version, List<VersionFileDto> files, string entry, bool react)
    {
        var npm = version.Dependencies.Where(d => d.Kind == DependencyKind.Npm && d.PackageName is not null).ToList();
        var json = new JsonObject
        {
            ["name"] = Scope + "/" + asset.Slug,
            ["version"] = version.Version,
            ["description"] = asset.Summary,
            ["license"] = LicenseTexts.PackageLicense(asset),
            ["private"] = true,
            ["type"] = "module",
            ["main"] = "./" + entry,
            ["types"] = "./" + entry,
            ["exports"] = new JsonObject { ["."] = "./" + entry },
            ["files"] = new JsonArray([.. files.Select(f => (JsonNode)JsonValue.Create(f.Path)!)]),
            ["keywords"] = new JsonArray([.. asset.Tags.Select(t => (JsonNode)JsonValue.Create(t.Slug)!)]),
        };

        var dependencies = new JsonObject();
        foreach (var dependency in npm.Where(d => !ReactPackages.Contains(d.PackageName)).OrderBy(d => d.PackageName, StringComparer.Ordinal))
        {
            dependencies[dependency.PackageName!] = string.IsNullOrWhiteSpace(dependency.VersionRange) ? "*" : dependency.VersionRange;
        }

        if (dependencies.Count > 0)
        {
            json["dependencies"] = dependencies;
        }

        if (react || npm.Any(d => ReactPackages.Contains(d.PackageName)))
        {
            json["peerDependencies"] = new JsonObject { ["react"] = PeerRange, ["react-dom"] = PeerRange };
        }

        return json.ToJsonString(Indented) + "\n";
    }

    private static string Readme(AssetDto asset, VersionDetailDto version, bool react)
    {
        var text = new StringBuilder();
        text.Append("# ").Append(asset.Name).Append("\n\n").Append(asset.Summary).Append("\n\n");
        text.Append("```sh\nnpm install ./").Append(FileName(asset, version)).Append("\n```\n\n");
        foreach (var doc in version.Docs)
        {
            text.Append("## ").Append(SectionTitle(doc.Section)).Append("\n\n").Append(doc.Markdown.Trim()).Append("\n\n");
        }

        var assets = version.Dependencies.Where(d => d.Asset is not null).Select(d => d.Asset!.Name).ToList();
        if (assets.Count > 0)
        {
            text.Append("## Other CodeAtlas assets it uses\n\nNot included; add them too: ").Append(string.Join(", ", assets)).Append(".\n\n");
        }

        text.Append("## Licence\n\n")
            .Append(asset.License?.SpdxId is null ? "All rights reserved: no licence is granted" : asset.License.Name + " (" + asset.License.SpdxId + ")")
            .Append(". See LICENSE.\n\n");
        text.Append("---\n\nGenerated by CodeAtlas from version ").Append(version.Version)
            .Append(". The package ships TypeScript source")
            .Append(react ? " (React is a peer dependency)" : string.Empty)
            .Append(": your bundler must compile TypeScript from dependencies (Vite does; Next.js needs `transpilePackages`). ")
            .Append("It is marked private so it cannot be published by accident.\n");
        return text.ToString();
    }

    private static string SectionTitle(string section) => section switch
    {
        "api" => "API",
        "edgeCases" => "Edge cases",
        _ => char.ToUpperInvariant(section[0]) + section[1..],
    };

    private static bool IsTypeScript(VersionFileDto file) =>
        file.Path.EndsWith(".ts", StringComparison.Ordinal) || file.Path.EndsWith(".tsx", StringComparison.Ordinal);

    private static void Add(TarWriter tar, string path, string content)
    {
        tar.WriteEntry(new PaxTarEntry(TarEntryType.RegularFile, "package/" + path)
        {
            Mode = UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.GroupRead | UnixFileMode.OtherRead,
            ModificationTime = FixedTime,
            DataStream = new MemoryStream(Encoding.UTF8.GetBytes(content)),
        });
    }
}
