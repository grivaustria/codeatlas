using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using CodeAtlas.Application.Features.Assets;
using CodeAtlas.Application.Features.Versions;

namespace CodeAtlas.Application.Features.Workspaces;

public sealed record WorkspaceFileDto(string Path, string Language, string Content, int SizeBytes, string Sha256);

/// <summary>The caller's saved UI state; <c>null</c> on the workspace until the first session write.</summary>
public sealed record WorkspaceSessionDto(IReadOnlyList<string> OpenTabs, string? ActiveFilePath, JsonElement? Layout, DateTime LastOpenedAt);

/// <summary>
/// A workspace with its drafts. <see cref="BaseVersion"/> is the version the drafts were copied from;
/// when <see cref="CurrentVersion"/> differs, a newer version exists and the editor offers Reset (D-20).
/// </summary>
public sealed record WorkspaceDto(
    Guid Uid,
    string Name,
    string Kind,
    string? Template,
    Guid? AssetUid,
    string? AssetSlug,
    string? BaseVersion,
    string? CurrentVersion,
    int Revision,
    IReadOnlyList<WorkspaceFileDto> Files,
    IReadOnlyList<string> Folders,
    JsonElement? Settings,
    WorkspaceSessionDto? Session);

/// <summary>
/// The whole draft set (D-20). <see cref="Revision"/> is the revision the editor loaded; a different stored
/// revision means another save happened in between (409). Files follow the version snapshot rules.
/// </summary>
public sealed record WorkspaceSaveInput(
    [Range(0, int.MaxValue)] int Revision,
    IReadOnlyList<VersionFileInput>? Files,
    IReadOnlyList<string>? Folders);

/// <summary>A scratch project in the Scratch Workspace list (D-35).</summary>
public sealed record ScratchSummaryDto(Guid Uid, string Name, string? Template, int FileCount, DateTime UpdatedAt, bool IsActive);

/// <summary>A new scratch project: name, optional template and its starting files (D-35).</summary>
public sealed record ScratchCreateInput(
    [Required, MaxLength(120)] string Name,
    [MaxLength(16)] string? Template,
    IReadOnlyList<VersionFileInput>? Files,
    IReadOnlyList<string>? Folders);

public sealed record WorkspaceNameInput([Required, MaxLength(120)] string Name);

/// <summary>
/// Promotes a scratch project (D-36). <see cref="Revision"/> is the saved revision the owner promotes; the asset
/// fields are the same as when registering an asset.
/// </summary>
public sealed record PromoteInput([Range(0, int.MaxValue)] int Revision, [Required] AssetInput Asset);

/// <summary>
/// A version from the workspace's saved files (D-38): <see cref="Revision"/> is the saved revision; the description
/// is required (D-40).
/// </summary>
public sealed record WorkspaceVersionInput(
    [Range(0, int.MaxValue)] int Revision,
    [Required, RegularExpression("^(patch|minor|major)$", ErrorMessage = "Use patch, minor or major.")] string Bump,
    [MaxLength(1000)] string? ChangeDescription);

public sealed class ScratchQuery
{
    /// <summary>true lists archived scratch projects instead of active ones.</summary>
    public bool Archived { get; set; }
}

/// <summary>The preview template (D-26); null lets the editor infer it from the files.</summary>
public sealed record WorkspaceTemplateInput([MaxLength(16)] string? Template);

/// <summary>UI state (D-21): open tabs in order, the active file, panel layout and editor settings (D-22).</summary>
public sealed record WorkspaceSessionInput(
    IReadOnlyList<string>? OpenTabs,
    [MaxLength(260)] string? ActiveFilePath,
    JsonElement? Layout,
    JsonElement? Settings);
