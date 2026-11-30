using CodeAtlas.Application.Common.Files;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Common.Text;
using CodeAtlas.Application.Features.Versions;

namespace CodeAtlas.UnitTests;

public sealed class SemanticVersionTests
{
    private static readonly string[] Unordered = ["1.10.0", "1.2.0", "2.0.0", "1.2.10", "1.2.9"];

    [Theory]
    [InlineData("1.2.3", "patch", "1.2.4")]
    [InlineData("1.2.3", "minor", "1.3.0")]
    [InlineData("1.2.3", "major", "2.0.0")]
    [InlineData("0.9.12", "PATCH", "0.9.13")]
    public void Bump_moves_the_right_part(string from, string bump, string expected)
    {
        Assert.Equal(expected, SemanticVersion.Parse(from).Bump(bump).ToString());
    }

    [Theory]
    [InlineData("1.2")]
    [InlineData("01.2.3")]
    [InlineData("1.2.3-beta")]
    [InlineData("v1.2.3")]
    [InlineData("")]
    [InlineData(null)]
    public void TryParse_rejects_anything_but_plain_semver(string? text)
    {
        Assert.False(SemanticVersion.TryParse(text, out _));
    }

    [Fact]
    public void Versions_order_numerically_not_as_text()
    {
        var sorted = Unordered.Select(SemanticVersion.Parse).Order().Select(v => v.ToString());
        Assert.Equal(["1.2.0", "1.2.9", "1.2.10", "1.10.0", "2.0.0"], sorted);
        Assert.True(SemanticVersion.Parse("1.10.0") > SemanticVersion.Parse("1.9.9"));
    }

    [Fact]
    public void Bump_rejects_an_unknown_kind()
    {
        Assert.Throws<ArgumentException>(() => SemanticVersion.Initial.Bump("huge"));
    }
}

public sealed class AssetPathTests
{
    [Theory]
    [InlineData("src/data-table.tsx", "src/data-table.tsx")]
    [InlineData(@"src\hooks\use-toggle.ts", "src/hooks/use-toggle.ts")]
    [InlineData("  README.md ", "README.md")]
    [InlineData("src/@types/index.d.ts", "src/@types/index.d.ts")]
    public void Valid_paths_are_normalised(string raw, string expected)
    {
        Assert.Null(AssetPath.Check(raw, out var normalized));
        Assert.Equal(expected, normalized);
    }

    [Theory]
    [InlineData("../secret.txt")]
    [InlineData("src/../../etc/passwd")]
    [InlineData("./index.ts")]
    [InlineData("/etc/passwd")]
    [InlineData(@"C:\Windows\win.ini")]
    [InlineData("c:relative.txt")]
    [InlineData("src//index.ts")]
    [InlineData("src/")]
    [InlineData("src/my file.ts")]
    [InlineData("src/<script>.ts")]
    [InlineData("")]
    public void Unsafe_or_malformed_paths_are_rejected(string raw)
    {
        Assert.NotNull(AssetPath.Check(raw, out _));
    }

    [Fact]
    public void Paths_longer_than_260_characters_are_rejected()
    {
        Assert.NotNull(AssetPath.Check(new string('a', 261), out _));
        Assert.Null(AssetPath.Check(new string('a', 260), out _));
    }

    [Fact]
    public void Duplicates_are_found_ignoring_case()
    {
        Assert.Equal("src/Index.ts", AssetPath.FirstDuplicate(["src/index.ts", "src/app.ts", "src/Index.ts"]));
        Assert.Null(AssetPath.FirstDuplicate(["a.ts", "b.ts"]));
    }
}

public sealed class LanguageMapTests
{
    [Theory]
    [InlineData("src/data-table.tsx", "typescript")]
    [InlineData("helpers/format.JS", "javascript")]
    [InlineData("Query.sql", "sql")]
    [InlineData("Program.cs", "csharp")]
    [InlineData("Makefile", "plaintext")]
    [InlineData("src.d/README", "plaintext")]
    [InlineData(".gitignore", "plaintext")]
    public void Languages_come_from_the_extension(string path, string expected)
    {
        Assert.Equal(expected, LanguageMap.FromPath(path));
    }
}

public sealed class VersionSnapshotTests
{
    private static VersionInput Input(
        IReadOnlyList<VersionFileInput>? files = null,
        IReadOnlyList<VersionDocInput>? docs = null,
        IReadOnlyList<VersionExampleInput>? examples = null,
        IReadOnlyList<VersionDependencyInput>? dependencies = null) =>
        new("patch", null, null, files, docs, examples, dependencies);

    [Fact]
    public void Files_get_language_size_and_hash()
    {
        var snapshot = VersionSnapshot.From(Input(files: [new VersionFileInput(@"src\b.ts", null, "export const b = 1;\n"), new VersionFileInput("a.css", null, "")]));
        Assert.Equal(["a.css", "src/b.ts"], snapshot.Files.Select(f => f.Path));
        var file = snapshot.Files[1];
        Assert.Equal("typescript", file.Language);
        Assert.Equal(20, file.SizeBytes);
        Assert.Equal(64, file.Sha256.Length);
    }

    [Fact]
    public void Every_problem_is_reported_at_once()
    {
        var error = Assert.Throws<ApiException>(() => VersionSnapshot.From(Input(
            files: [new VersionFileInput("../x.ts", null, ""), new VersionFileInput("a.ts", null, ""), new VersionFileInput("A.ts", null, "")],
            docs: [new VersionDocInput("secrets", "x")],
            examples: [new VersionExampleInput("Bad JSON", null, null, "{not json", null)],
            dependencies: [new VersionDependencyInput("npm", "Not A Name", null, null), new VersionDependencyInput("asset", null, null, null)])));
        Assert.Equal(ErrorCodes.ValidationError, error.Type);
        Assert.Contains("Files[0].Path", error.Message, StringComparison.Ordinal);
        Assert.Contains("used twice", error.Message, StringComparison.Ordinal);
        Assert.Contains("Docs[0].Section", error.Message, StringComparison.Ordinal);
        Assert.Contains("Examples[0].InputJson", error.Message, StringComparison.Ordinal);
        Assert.Contains("Dependencies[0].PackageName", error.Message, StringComparison.Ordinal);
        Assert.Contains("Dependencies[1].DependsOnAssetUid", error.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void Oversized_files_are_rejected()
    {
        var big = new string('x', VersionSnapshot.MaxFileBytes + 1);
        Assert.Throws<ApiException>(() => VersionSnapshot.From(Input(files: [new VersionFileInput("big.txt", null, big)])));
    }

    [Fact]
    public void Docs_follow_section_order_and_blank_sections_drop()
    {
        var snapshot = VersionSnapshot.From(Input(docs:
        [
            new VersionDocInput("changelog", "- first"), new VersionDocInput("Overview", "# Hi"), new VersionDocInput("usage", "   "),
            new VersionDocInput("edgeCases", "Empty input returns []"),
        ]));
        Assert.Equal(["overview", "edgeCases", "changelog"], snapshot.Docs.Select(d => d.Section));
    }

    [Fact]
    public void Fingerprint_ignores_input_order_and_json_whitespace()
    {
        var a = VersionSnapshot.From(Input(
            files: [new VersionFileInput("b.ts", null, "b"), new VersionFileInput("a.ts", null, "a")],
            examples: [new VersionExampleInput("One", null, null, "{ \"x\": 1 }", null)],
            dependencies: [new VersionDependencyInput("npm", "react", "^19.0.0", null), new VersionDependencyInput("npm", "clsx", null, null)]));
        var b = VersionSnapshot.From(Input(
            files: [new VersionFileInput("a.ts", null, "a"), new VersionFileInput("b.ts", null, "b")],
            examples: [new VersionExampleInput("One", null, null, "{\"x\":1}", null)],
            dependencies: [new VersionDependencyInput("npm", "clsx", null, null), new VersionDependencyInput("npm", "react", "^19.0.0", null)]));
        Assert.Equal(a.Fingerprint(), b.Fingerprint());

        var c = VersionSnapshot.From(Input(files: [new VersionFileInput("a.ts", null, "a!"), new VersionFileInput("b.ts", null, "b")]));
        Assert.NotEqual(a.Fingerprint(), c.Fingerprint());
    }

    [Theory]
    [InlineData("react", true)]
    [InlineData("@tanstack/react-query", true)]
    [InlineData("React", false)]
    [InlineData("../evil", false)]
    public void Npm_names_follow_npm_rules(string name, bool valid)
    {
        var input = Input(dependencies: [new VersionDependencyInput("npm", name, null, null)]);
        if (valid)
        {
            Assert.Single(VersionSnapshot.From(input).Dependencies);
            return;
        }

        Assert.Throws<ApiException>(() => VersionSnapshot.From(input));
    }
}
