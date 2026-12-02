using System.Text;
using CodeAtlas.Application.Features.Assets;

namespace CodeAtlas.Application.Features.Licenses;

/// <summary>
/// The licence notice that travels with an exported asset (legal programme Phase 3b): the <c>LICENSE</c> file in
/// ZIP and npm downloads and the npm <c>license</c> field. Full texts are verbatim SPDX copies embedded in this
/// assembly (<c>Features/Licenses/Texts/SOURCE.md</c>); only MIT's copyright template line is filled in.
/// </summary>
public static class LicenseTexts
{
    /// <summary>npm's value for "no licence granted" (all rights reserved or not yet confirmed).</summary>
    public const string Unlicensed = "UNLICENSED";

    public const string FileName = "LICENSE";

    private const string MitTemplateLine = "Copyright (c) <year> <copyright holders>";

    /// <summary>The verbatim text for <paramref name="spdxId"/>, or null when none is embedded.</summary>
    public static string? FullText(string spdxId)
    {
        using var stream = typeof(LicenseTexts).Assembly.GetManifestResourceStream("CodeAtlas.Licenses." + spdxId + ".txt");
        if (stream is null)
        {
            return null;
        }

        using var reader = new StreamReader(stream, Encoding.UTF8);
        return reader.ReadToEnd();
    }

    /// <summary>The SPDX id for package.json, or <see cref="Unlicensed"/> when no licence is granted.</summary>
    public static string PackageLicense(AssetDto asset) => asset.License?.SpdxId ?? Unlicensed;

    /// <summary>The <c>LICENSE</c> file for an exported asset.</summary>
    public static string LicenseFile(AssetDto asset)
    {
        var notice = Notice(asset);
        var license = asset.License;
        if (license?.SpdxId is not { } spdxId)
        {
            return Reserved(notice, confirmed: license is not null);
        }

        var text = FullText(spdxId);
        if (spdxId == "MIT" && text is not null && notice is not null && text.Contains(MitTemplateLine, StringComparison.Ordinal))
        {
            return Normalize(text.Replace(MitTemplateLine, notice, StringComparison.Ordinal));
        }

        var file = new StringBuilder();
        file.Append(license.Name).Append(" (").Append(spdxId).Append(")\n");
        if (notice is not null)
        {
            file.Append(notice).Append('\n');
        }

        file.Append('\n');
        if (text is null)
        {
            file.Append("This asset is licensed under the ").Append(license.Name).Append(". The full licence text is at ")
                .Append(license.FullTextUrl ?? "the licence steward's website").Append(".\n");
            return file.ToString();
        }

        file.Append("This asset is licensed under the ").Append(license.Name).Append(". The full licence text follows.\n\n")
            .Append(new string('-', 72)).Append("\n\n").Append(text);
        return Normalize(file.ToString());
    }

    private static string? Notice(AssetDto asset) =>
        asset.CopyrightHolder is { Length: > 0 } holder && asset.CopyrightYear is { } year
            ? "Copyright (c) " + year + " " + holder
            : null;

    private static string Reserved(string? notice, bool confirmed)
    {
        var file = new StringBuilder();
        file.Append(notice ?? "Copyright (c) the copyright holder").Append(". All rights reserved.\n\n");
        if (!confirmed)
        {
            file.Append("No licence has been confirmed for this asset.\n\n");
        }

        file.Append("No licence is granted. You may not copy, modify, publish or redistribute this asset, in whole or in part, ")
            .Append("without the copyright holder's written permission, except as the law allows.\n");
        return file.ToString();
    }

    private static string Normalize(string text) => text.EndsWith('\n') ? text : text + "\n";
}
