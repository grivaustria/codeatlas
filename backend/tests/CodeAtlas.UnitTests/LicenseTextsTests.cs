using System.Security.Cryptography;
using System.Text;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Application.Features.Licenses;

namespace CodeAtlas.UnitTests;

/// <summary>The LICENSE file and npm licence value that travel with exports (legal programme Phase 3b).</summary>
public sealed class LicenseTextsTests
{
    private static readonly AssetLicenseDto Mit = new("mit", "MIT", "MIT License", "s", "r", "https://opensource.org/license/mit");
    private static readonly AssetLicenseDto Apache = new("apache-2.0", "Apache-2.0", "Apache License 2.0", "s", "r", "https://www.apache.org/licenses/LICENSE-2.0");
    private static readonly AssetLicenseDto Reserved = new("all-rights-reserved", null, "All rights reserved", "s", "r", null);

    private static AssetDto Asset(AssetLicenseDto? license, string? holder = "Example Holder", int? year = 2025) =>
        new(Guid.NewGuid(), "status-badge", "Status badge", "summary", "Public", new CodeName("component", "Component"), null, null,
            DateTime.UtcNow, null, true, [], "1.0.0", 0, false, license, holder, year);

    /// <summary>The embedded texts are the verbatim SPDX v3.29.0 copies listed in Features/Licenses/Texts/SOURCE.md.</summary>
    [Theory]
    [InlineData("MIT", "b05785f9f18e6716bab63424b11454513b9943a222595b70411009202fc592b5")]
    [InlineData("Apache-2.0", "074e6e32c86a4c0ef8b3ed25b721ca23aca83df277cd88106ef7177c354615ff")]
    [InlineData("GPL-3.0-or-later", "fb981668c18a279e285fc4d83fba1e836cc84dd4daa73c9697d3cfd2d8aca6e0")]
    public void Embedded_texts_are_unchanged_verbatim_copies(string spdxId, string sha256)
    {
        var text = LicenseTexts.FullText(spdxId);
        Assert.NotNull(text);
        Assert.Equal(sha256, Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(text))));
    }

    [Fact]
    public void Mit_fills_in_the_copyright_line_and_keeps_the_rest_verbatim()
    {
        var file = LicenseTexts.LicenseFile(Asset(Mit));
        var template = LicenseTexts.FullText("MIT")!;
        Assert.StartsWith("MIT License\n\nCopyright (c) 2025 Example Holder\n", file, StringComparison.Ordinal);
        Assert.DoesNotContain("<year>", file, StringComparison.Ordinal);
        Assert.Equal(template.Replace("Copyright (c) <year> <copyright holders>", "Copyright (c) 2025 Example Holder", StringComparison.Ordinal).TrimEnd('\n'), file.TrimEnd('\n'));
    }

    [Fact]
    public void Apache_gets_a_notice_header_and_the_full_text_verbatim()
    {
        var file = LicenseTexts.LicenseFile(Asset(Apache));
        Assert.StartsWith("Apache License 2.0 (Apache-2.0)\nCopyright (c) 2025 Example Holder\n", file, StringComparison.Ordinal);
        Assert.Contains(LicenseTexts.FullText("Apache-2.0")!.TrimEnd('\n'), file, StringComparison.Ordinal);
    }

    [Fact]
    public void All_rights_reserved_grants_nothing()
    {
        var file = LicenseTexts.LicenseFile(Asset(Reserved));
        Assert.StartsWith("Copyright (c) 2025 Example Holder. All rights reserved.", file, StringComparison.Ordinal);
        Assert.Contains("No licence is granted", file, StringComparison.Ordinal);
        Assert.DoesNotContain("not been confirmed", file, StringComparison.Ordinal);
        Assert.DoesNotContain("No licence has been confirmed", file, StringComparison.Ordinal);
    }

    [Fact]
    public void An_unconfirmed_licence_is_all_rights_reserved_and_says_so()
    {
        var file = LicenseTexts.LicenseFile(Asset(null, holder: null, year: null));
        Assert.StartsWith("Copyright (c) the copyright holder. All rights reserved.", file, StringComparison.Ordinal);
        Assert.Contains("No licence has been confirmed for this asset.", file, StringComparison.Ordinal);
        Assert.Contains("No licence is granted", file, StringComparison.Ordinal);
    }

    [Fact]
    public void A_licence_without_an_embedded_text_points_to_the_official_text()
    {
        var other = new AssetLicenseDto("bsd-3-clause", "BSD-3-Clause", "BSD 3-Clause", "s", "r", "https://opensource.org/license/bsd-3-clause");
        var file = LicenseTexts.LicenseFile(Asset(other));
        Assert.Contains("The full licence text is at https://opensource.org/license/bsd-3-clause.", file, StringComparison.Ordinal);
    }

    [Fact]
    public void The_npm_licence_is_the_spdx_id_or_unlicensed()
    {
        Assert.Equal("MIT", LicenseTexts.PackageLicense(Asset(Mit)));
        Assert.Equal("UNLICENSED", LicenseTexts.PackageLicense(Asset(Reserved)));
        Assert.Equal("UNLICENSED", LicenseTexts.PackageLicense(Asset(null)));
    }
}
