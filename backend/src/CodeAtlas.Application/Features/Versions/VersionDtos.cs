using System.ComponentModel.DataAnnotations;

namespace CodeAtlas.Application.Features.Versions;

public sealed record VersionSummaryDto(string Version, string ChangeDescription, DateTime CreatedAt, int FileCount, bool IsCurrent);

public sealed record VersionFileDto(string Path, string Language, string Content, int SizeBytes, string Sha256);

public sealed record VersionDocDto(string Section, string Markdown);

public sealed record VersionExampleDto(string Title, string? Description, string? SampleCode, string? InputJson, string? ExpectedOutputJson);

public sealed record DependencyAssetDto(Guid Uid, string Slug, string Name);

public sealed record VersionDependencyDto(string Kind, string? PackageName, string? VersionRange, DependencyAssetDto? Asset);

public sealed record VersionDetailDto(
    string Version,
    string ChangeDescription,
    DateTime CreatedAt,
    bool IsCurrent,
    IReadOnlyList<VersionFileDto> Files,
    IReadOnlyList<VersionDocDto> Docs,
    IReadOnlyList<VersionExampleDto> Examples,
    IReadOnlyList<VersionDependencyDto> Dependencies);

public sealed record VersionFileInput(
    [Required, MaxLength(260)] string Path,
    [MaxLength(32)] string? Language,
    [Required(AllowEmptyStrings = true)] string Content);

public sealed record VersionDocInput([Required, MaxLength(32)] string Section, [Required(AllowEmptyStrings = true)] string Markdown);

public sealed record VersionExampleInput(
    [Required, MaxLength(120)] string Title,
    [MaxLength(1000)] string? Description,
    string? SampleCode,
    string? InputJson,
    string? ExpectedOutputJson);

public sealed record VersionDependencyInput(
    [Required, RegularExpression("^(npm|nuget|asset)$", ErrorMessage = "Use npm, nuget or asset.")] string Kind,
    [MaxLength(214)] string? PackageName,
    [MaxLength(64)] string? VersionRange,
    Guid? DependsOnAssetUid);

/// <summary>
/// A full snapshot of the asset's content (D-13). <see cref="BaseVersion"/> is the version the edit started
/// from (null when the asset has none yet); a different current version means someone saved in between.
/// </summary>
public sealed record VersionInput(
    [Required, RegularExpression("^(patch|minor|major)$", ErrorMessage = "Use patch, minor or major.")] string Bump,
    [MaxLength(1000)] string? ChangeDescription,
    [MaxLength(32)] string? BaseVersion,
    IReadOnlyList<VersionFileInput>? Files,
    IReadOnlyList<VersionDocInput>? Docs,
    IReadOnlyList<VersionExampleInput>? Examples,
    IReadOnlyList<VersionDependencyInput>? Dependencies);
