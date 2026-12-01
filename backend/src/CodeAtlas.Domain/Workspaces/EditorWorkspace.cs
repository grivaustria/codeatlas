using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Workspaces;

/// <summary>
/// A multi-file working copy open in the editor (FR-EDIT-04): either an asset's drafts (one per asset,
/// copied from <see cref="BaseVersion"/>) or a scratch project (Phase 5). Saving it never creates a version (D-20).
/// </summary>
public class EditorWorkspace : AuditableEntity
{
    public int EditorWorkspaceId { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary><see cref="WorkspaceKind"/>.</summary>
    public string Kind { get; set; } = WorkspaceKind.Asset;

    public int? AssetId { get; set; }

    public Asset? Asset { get; set; }

    /// <summary>The version the drafts were copied from; null when the asset had no version yet.</summary>
    public int? BaseVersionId { get; set; }

    public AssetVersion? BaseVersion { get; set; }

    /// <summary>Preview template (react-ts, vanilla, …); chosen in Phase 4.</summary>
    public string? Template { get; set; }

    /// <summary>Editor settings as JSON (D-22); never interpreted by the API beyond a size check.</summary>
    public string? SettingsJson { get; set; }

    /// <summary>Bumped on every draft save; a save carrying an older value is rejected (409).</summary>
    public int Revision { get; set; }

    public ICollection<WorkspaceFile> Files { get; set; } = [];

    public ICollection<WorkspaceFolder> Folders { get; set; } = [];

    public ICollection<WorkspaceSession> Sessions { get; set; } = [];
}

public static class WorkspaceKind
{
    public const string Asset = "asset";
    public const string Scratch = "scratch";
}

/// <summary>A draft file. Content is data: never compiled or run by the API (D-06).</summary>
public class WorkspaceFile : AuditableEntity
{
    public int WorkspaceFileId { get; set; }

    public int EditorWorkspaceId { get; set; }

    public EditorWorkspace? EditorWorkspace { get; set; }

    public string Path { get; set; } = string.Empty;

    public string Language { get; set; } = string.Empty;

    public string Content { get; set; } = string.Empty;

    public int SizeBytes { get; set; }

    public string Sha256 { get; set; } = string.Empty;

    public int SortOrder { get; set; }
}

/// <summary>An empty folder kept in the tree (D-23); folders that hold files come from the file paths.</summary>
public class WorkspaceFolder : AuditableEntity
{
    public int WorkspaceFolderId { get; set; }

    public int EditorWorkspaceId { get; set; }

    public EditorWorkspace? EditorWorkspace { get; set; }

    public string Path { get; set; } = string.Empty;
}

/// <summary>Per-user UI state restored on reopen: open tabs, active file, panel layout (D-21).</summary>
public class WorkspaceSession : AuditableEntity
{
    public int WorkspaceSessionId { get; set; }

    public int EditorWorkspaceId { get; set; }

    public EditorWorkspace? EditorWorkspace { get; set; }

    public int AppUserId { get; set; }

    /// <summary>JSON array of open file paths, in tab order.</summary>
    public string OpenTabsJson { get; set; } = "[]";

    public string? LayoutJson { get; set; }

    public string? ActiveFilePath { get; set; }

    public DateTime LastOpenedAt { get; set; }
}
