using System.ComponentModel.DataAnnotations;
using CodeAtlas.Application.Features.Versions;

namespace CodeAtlas.Application.Features.ImportExport;

/// <summary>One uploaded file as the API hands it over: the client's file name (untrusted) and its bytes.</summary>
public sealed record UploadedFile(string FileName, byte[] Content);

/// <summary>
/// <c>codeatlas.json</c>: the metadata of one exported asset (D-46). Files, docs and examples may be inline
/// (a JSON-only import) or, in a ZIP, live next to it under <c>files/</c> and <c>docs/&lt;section&gt;.md</c>.
/// </summary>
public sealed record AssetManifest(
    string? Format,
    int? FormatVersion,
    string? Name,
    string? Summary,
    string? Type,
    string? Technology,
    string? Category,
    string? Visibility,
    IReadOnlyList<string>? Tags,
    string? Version,
    IReadOnlyList<ManifestDependency>? Dependencies,
    IReadOnlyList<VersionPropertyInput>? Properties,
    IReadOnlyList<VersionExampleInput>? Examples,
    IReadOnlyList<VersionDocInput>? Docs,
    IReadOnlyList<VersionFileInput>? Files)
{
    public const string FormatName = "codeatlas-asset";
    public const int CurrentFormatVersion = 1;
    public const string FileName = "codeatlas.json";
}

/// <summary>A dependency in a manifest; another asset is named by slug because Uids differ between libraries.</summary>
public sealed record ManifestDependency(string Kind, string? PackageName, string? VersionRange, string? AssetSlug);

public sealed record ImportFileDto(string Path, string Language, int SizeBytes);

/// <summary>
/// An asset the upload would create. <see cref="Fingerprint"/> ties a confirm to this exact content; an
/// empty one means the candidate has <see cref="Errors"/> and cannot be imported.
/// </summary>
public sealed record ImportCandidateDto(
    int Index,
    string Fingerprint,
    string Name,
    string Summary,
    string TypeCode,
    string? TechnologyCode,
    Guid? CategoryUid,
    string? CategoryName,
    string Visibility,
    IReadOnlyList<string> Tags,
    string SuggestedSlug,
    bool SlugTaken,
    IReadOnlyList<ImportFileDto> Files,
    IReadOnlyList<string> DocSections,
    int ExampleCount,
    int DependencyCount,
    int PropertyCount,
    IReadOnlyList<string> Warnings,
    IReadOnlyList<string> Errors);

public sealed record ImportPreviewDto(IReadOnlyList<ImportCandidateDto> Candidates, IReadOnlyList<string> Warnings);

/// <summary>The owner's choice for one previewed candidate; only included candidates are sent.</summary>
public sealed record ImportChoice(
    [Range(0, 1000)] int Index,
    [Required, StringLength(64, MinimumLength = 64)] string Fingerprint,
    [Required, MaxLength(120)] string Name,
    [Required, MaxLength(500)] string Summary,
    [Required, MaxLength(32)] string TypeCode,
    Guid? CategoryUid,
    [MaxLength(32)] string? TechnologyCode,
    [Required, RegularExpression("^(Private|Public)$", ErrorMessage = "Use Private or Public.")] string Visibility,
    [MaxLength(40)] string? LicenseCode = null,
    [MaxLength(200)] string? CopyrightHolder = null,
    [Range(1970, 9999)] int? CopyrightYear = null);

public sealed record ImportConfirmInput([Required, MinLength(1), MaxLength(100)] IReadOnlyList<ImportChoice> Items);

public sealed record ImportedAssetDto(Guid Uid, string Slug, string Name, string Version);

public sealed record ImportResultDto(IReadOnlyList<ImportedAssetDto> Assets);
