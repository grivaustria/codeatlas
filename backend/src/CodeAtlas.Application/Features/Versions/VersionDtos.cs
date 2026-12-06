using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace CodeAtlas.Application.Features.Versions;

public sealed record VersionSummaryDto(
    string Version, string ChangeDescription, DateTime CreatedAt, int FileCount, bool IsCurrent, string? RestoredFrom);

public sealed record VersionFileDto(string Path, string Language, string Content, int SizeBytes, string Sha256);

public sealed record VersionDocDto(string Section, string Markdown);

public sealed record VersionExampleDto(string Title, string? Description, string? SampleCode, string? InputJson, string? ExpectedOutputJson);

public sealed record DependencyAssetDto(Guid Uid, string Slug, string Name);

public sealed record VersionDependencyDto(string Kind, string? PackageName, string? VersionRange, DependencyAssetDto? Asset);

/// <summary>A configurable property (D-31, D-32); schema and default are JSON values.</summary>
public sealed record VersionPropertyDto(string Name, string Label, string Kind, JsonElement? Schema, JsonElement? DefaultValue, bool IsRequired);

public sealed record VersionDetailDto(
    string Version,
    string ChangeDescription,
    DateTime CreatedAt,
    bool IsCurrent,
    string? RestoredFrom,
    IReadOnlyList<VersionFileDto> Files,
    IReadOnlyList<VersionDocDto> Docs,
    IReadOnlyList<VersionExampleDto> Examples,
    IReadOnlyList<VersionDependencyDto> Dependencies,
    IReadOnlyList<VersionPropertyDto> Properties);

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

/// <summary>A property of the version (D-32); the rules live in <see cref="PropertyRules"/>.</summary>
public sealed record VersionPropertyInput(
    [Required, MaxLength(64)] string Name,
    [MaxLength(64)] string? Label,
    [Required, MaxLength(16)] string Kind,
    JsonElement? Schema,
    JsonElement? DefaultValue,
    bool IsRequired);

/// <summary>Restores a version as a new one (D-41); the description is optional (D-64).</summary>
public sealed record RestoreInput(
    [Required, RegularExpression("^(patch|minor|major)$", ErrorMessage = "Use patch, minor or major.")] string Bump,
    [MaxLength(1000)] string? ChangeDescription);

/// <summary>Two versions to compare (D-42): semantic versions or <c>current</c>.</summary>
public sealed class CompareQuery
{
    [Required, MaxLength(32)]
    public string From { get; set; } = string.Empty;

    [Required, MaxLength(32)]
    public string To { get; set; } = string.Empty;
}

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
    IReadOnlyList<VersionDependencyInput>? Dependencies,
    IReadOnlyList<VersionPropertyInput>? Properties = null);
