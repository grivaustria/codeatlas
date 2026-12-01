using System.Text.Json;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Versions;
using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Preview;
using CodeAtlas.Domain.Workspaces;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Workspaces;

/// <summary>
/// Editor workspaces (FR-EDIT-04, D-20…D-23). Owner only (the controller requires sign-in). Drafts are
/// saved as a whole set with a revision check; versions are never touched. Session writes are UI state
/// and skip the audit trail (D-21).
/// </summary>
public sealed class WorkspaceService(IAppDbContext db, IRequestContext request, TimeProvider clock)
{
    /// <summary>Returns the asset's workspace, creating it from the current version on first open.</summary>
    public async Task<WorkspaceDto> OpenForAssetAsync(Guid assetUid, CancellationToken cancellationToken)
    {
        var asset = await db.Assets.AsNoTracking().SingleOrDefaultAsync(a => a.Uid == assetUid, cancellationToken)
            ?? throw ApiException.NotFound("Asset");
        var existing = await db.EditorWorkspaces.AsNoTracking()
            .Where(w => w.AssetId == asset.AssetId && w.IsActive).Select(w => (Guid?)w.Uid)
            .SingleOrDefaultAsync(cancellationToken);
        if (existing is { } uid)
        {
            return await GetAsync(uid, cancellationToken);
        }

        var workspace = new EditorWorkspace { Name = asset.Name, Kind = WorkspaceKind.Asset, AssetId = asset.AssetId };
        db.EditorWorkspaces.Add(workspace);
        await CopyCurrentVersionAsync(workspace, asset.CurrentVersionId, cancellationToken);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            // Unique active workspace per asset: a parallel open created it first.
            throw ApiException.Conflict("The workspace was just created by another request. Open it again.");
        }

        return await GetAsync(workspace.Uid, cancellationToken);
    }

    public async Task<WorkspaceDto> GetAsync(Guid uid, CancellationToken cancellationToken)
    {
        var workspace = await db.EditorWorkspaces.AsNoTracking()
            .Include(w => w.Files).Include(w => w.Folders).Include(w => w.BaseVersion)
            .Include(w => w.Asset).ThenInclude(a => a!.CurrentVersion)
            .SingleOrDefaultAsync(w => w.Uid == uid && w.IsActive, cancellationToken) ?? throw ApiException.NotFound("Workspace");
        var userId = request.UserId;
        var session = await db.WorkspaceSessions.AsNoTracking()
            .SingleOrDefaultAsync(s => s.EditorWorkspaceId == workspace.EditorWorkspaceId && s.AppUserId == userId, cancellationToken);
        return ToDto(workspace, session);
    }

    /// <summary>Replaces the drafts with <paramref name="input"/>; an unchanged set is a no-op.</summary>
    public async Task<WorkspaceDto> SaveAsync(Guid uid, WorkspaceSaveInput input, CancellationToken cancellationToken)
    {
        var draft = WorkspaceDraft.From(input);
        var workspace = await LoadTrackedAsync(uid, cancellationToken);
        if (workspace.Revision != input.Revision)
        {
            throw ApiException.Conflict("These files were saved somewhere else after you opened them. Reload to get the latest drafts.");
        }

        if (!draft.SameAs(Stored(workspace)))
        {
            Apply(workspace, draft);
            await SaveRevisionAsync(cancellationToken);
        }

        return await GetAsync(uid, cancellationToken);
    }

    /// <summary>Sets the preview template (D-26); null means "infer from the files". Reset keeps it.</summary>
    public async Task<WorkspaceDto> SetTemplateAsync(Guid uid, WorkspaceTemplateInput input, CancellationToken cancellationToken)
    {
        var template = string.IsNullOrWhiteSpace(input.Template) ? null : input.Template.Trim().ToLowerInvariant();
        if (template is not null && !PreviewTemplate.All.Contains(template))
        {
            throw ApiException.Validation("Template: use one of " + string.Join(", ", PreviewTemplate.All) + ".");
        }

        var workspace = await db.EditorWorkspaces.SingleOrDefaultAsync(w => w.Uid == uid && w.IsActive, cancellationToken)
            ?? throw ApiException.NotFound("Workspace");
        workspace.Template = template;
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(uid, cancellationToken);
    }

    /// <summary>Discards the drafts and copies the asset's current version again.</summary>
    public async Task<WorkspaceDto> ResetAsync(Guid uid, CancellationToken cancellationToken)
    {
        var workspace = await LoadTrackedAsync(uid, cancellationToken);
        var currentVersionId = await db.Assets.Where(a => a.AssetId == workspace.AssetId).Select(a => a.CurrentVersionId)
            .SingleOrDefaultAsync(cancellationToken);
        await CopyCurrentVersionAsync(workspace, currentVersionId, cancellationToken);
        await SaveRevisionAsync(cancellationToken);
        return await GetAsync(uid, cancellationToken);
    }

    /// <summary>
    /// Saves the caller's tabs, active file, layout and (when sent) the workspace settings without audit rows (D-21).
    /// </summary>
    public async Task<WorkspaceSessionDto> SaveSessionAsync(Guid uid, WorkspaceSessionInput input, CancellationToken cancellationToken)
    {
        var userId = request.UserId ?? throw ApiException.NotFound("Workspace");
        var workspace = await db.EditorWorkspaces.AsNoTracking().Where(w => w.Uid == uid && w.IsActive)
            .Select(w => new { w.EditorWorkspaceId, Paths = w.Files.Select(f => f.Path).ToList() })
            .SingleOrDefaultAsync(cancellationToken) ?? throw ApiException.NotFound("Workspace");

        // Tabs of files not saved yet are dropped rather than rejected: the debounced session write can
        // arrive before the draft save that creates them. Unknown paths are never stored.
        var paths = workspace.Paths.ToHashSet(StringComparer.Ordinal);
        var tabs = (input.OpenTabs ?? []).Where(paths.Contains).Distinct(StringComparer.Ordinal).ToList();
        if (tabs.Count > WorkspaceDraft.MaxOpenTabs)
        {
            throw ApiException.Validation("OpenTabs: at most " + WorkspaceDraft.MaxOpenTabs + " open tabs.");
        }

        var active = input.ActiveFilePath is { } path && tabs.Contains(path) ? path : tabs.FirstOrDefault();
        var tabsJson = JsonSerializer.Serialize(tabs);
        var layout = WorkspaceDraft.StateJson(input.Layout, "Layout");
        var settings = WorkspaceDraft.StateJson(input.Settings, "Settings");
        var now = clock.GetUtcNow().UtcDateTime;

        if (settings is not null)
        {
            await db.EditorWorkspaces.Where(w => w.EditorWorkspaceId == workspace.EditorWorkspaceId)
                .ExecuteUpdateAsync(set => set.SetProperty(w => w.SettingsJson, settings), cancellationToken);
        }

        var updated = await db.WorkspaceSessions
            .Where(s => s.EditorWorkspaceId == workspace.EditorWorkspaceId && s.AppUserId == userId)
            .ExecuteUpdateAsync(
                set => set.SetProperty(s => s.OpenTabsJson, tabsJson).SetProperty(s => s.ActiveFilePath, active)
                    .SetProperty(s => s.LayoutJson, layout).SetProperty(s => s.LastOpenedAt, now),
                cancellationToken);
        if (updated == 0)
        {
            db.WorkspaceSessions.Add(new WorkspaceSession
            {
                EditorWorkspaceId = workspace.EditorWorkspaceId, AppUserId = userId, OpenTabsJson = tabsJson,
                ActiveFilePath = active, LayoutJson = layout, LastOpenedAt = now,
            });
            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                throw ApiException.Conflict("The session was saved by another tab at the same time. Try again.");
            }
        }

        return new WorkspaceSessionDto(tabs, active, WorkspaceDraft.ParseState(layout), now);
    }

    private async Task<EditorWorkspace> LoadTrackedAsync(Guid uid, CancellationToken cancellationToken) =>
        await db.EditorWorkspaces.Include(w => w.Files).Include(w => w.Folders)
            .SingleOrDefaultAsync(w => w.Uid == uid && w.IsActive, cancellationToken) ?? throw ApiException.NotFound("Workspace");

    private async Task SaveRevisionAsync(CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            // Unique (workspace, path) or a parallel save of the same revision.
            throw ApiException.Conflict("These files were saved somewhere else at the same time. Reload to get the latest drafts.");
        }
    }

    /// <summary>Points the workspace at <paramref name="versionId"/> and replaces its drafts with that version's files.</summary>
    private async Task CopyCurrentVersionAsync(EditorWorkspace workspace, int? versionId, CancellationToken cancellationToken)
    {
        var files = versionId is { } id
            ? await db.AssetFiles.AsNoTracking().Where(f => f.AssetVersionId == id).OrderBy(f => f.Path)
                .Select(f => new SnapshotFile(f.Path, f.Language, f.Content, f.SizeBytes, f.Sha256)).ToListAsync(cancellationToken)
            : [];
        workspace.BaseVersionId = versionId;
        Apply(workspace, new WorkspaceDraft(files, []));
    }

    private static WorkspaceDraft Stored(EditorWorkspace workspace) =>
        new(
            workspace.Files.OrderBy(f => f.Path, StringComparer.Ordinal)
                .Select(f => new SnapshotFile(f.Path, f.Language, f.Content, f.SizeBytes, f.Sha256)).ToList(),
            workspace.Folders.Select(f => f.Path).OrderBy(p => p, StringComparer.Ordinal).ToList());

    /// <summary>
    /// Diffs by path: rows for kept paths are updated in place (so the unique (workspace, path) index never sees a
    /// delete and insert of the same path), new paths are inserted, missing ones hard-deleted (D-20).
    /// </summary>
    private void Apply(EditorWorkspace workspace, WorkspaceDraft draft)
    {
        var wanted = draft.Files.ToDictionary(f => f.Path, StringComparer.Ordinal);
        foreach (var stale in workspace.Files.Where(f => !wanted.ContainsKey(f.Path)).ToList())
        {
            workspace.Files.Remove(stale);
            db.WorkspaceFiles.Remove(stale);
        }

        var existing = workspace.Files.ToDictionary(f => f.Path, StringComparer.Ordinal);
        for (var i = 0; i < draft.Files.Count; i++)
        {
            var file = draft.Files[i];
            if (existing.TryGetValue(file.Path, out var row))
            {
                if (row.Sha256 != file.Sha256 || row.Language != file.Language || row.SortOrder != i)
                {
                    (row.Language, row.Content, row.SizeBytes, row.Sha256, row.SortOrder) = (file.Language, file.Content, file.SizeBytes, file.Sha256, i);
                }
            }
            else
            {
                workspace.Files.Add(new WorkspaceFile
                {
                    Path = file.Path, Language = file.Language, Content = file.Content, SizeBytes = file.SizeBytes, Sha256 = file.Sha256, SortOrder = i,
                });
            }
        }

        var folders = draft.Folders.ToHashSet(StringComparer.Ordinal);
        foreach (var stale in workspace.Folders.Where(f => !folders.Contains(f.Path)).ToList())
        {
            workspace.Folders.Remove(stale);
            db.WorkspaceFolders.Remove(stale);
        }

        var kept = workspace.Folders.Select(f => f.Path).ToHashSet(StringComparer.Ordinal);
        foreach (var path in draft.Folders.Where(p => !kept.Contains(p)))
        {
            workspace.Folders.Add(new WorkspaceFolder { Path = path });
        }

        workspace.Revision++;
    }

    private static WorkspaceDto ToDto(EditorWorkspace w, WorkspaceSession? session)
    {
        var tabs = session is null ? [] : JsonSerializer.Deserialize<List<string>>(session.OpenTabsJson) ?? [];
        return new WorkspaceDto(
            w.Uid,
            w.Name,
            w.Kind,
            w.Template,
            w.Asset?.Uid,
            w.Asset?.Slug,
            w.BaseVersion?.Version,
            w.Asset?.CurrentVersion?.Version,
            w.Revision,
            w.Files.OrderBy(f => f.Path, StringComparer.Ordinal)
                .Select(f => new WorkspaceFileDto(f.Path, f.Language, f.Content, f.SizeBytes, f.Sha256)).ToList(),
            w.Folders.Select(f => f.Path).OrderBy(p => p, StringComparer.Ordinal).ToList(),
            WorkspaceDraft.ParseState(w.SettingsJson),
            session is null ? null : new WorkspaceSessionDto(tabs, session.ActiveFilePath, WorkspaceDraft.ParseState(session.LayoutJson), session.LastOpenedAt));
    }
}
