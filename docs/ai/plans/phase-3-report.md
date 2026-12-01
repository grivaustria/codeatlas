# Phase 3 — Interactive editor: report

> **Status:** Done (pending owner review) · **Date:** 2026-12-01 · **Owner:** repo owner · Branch `feature/phase-3-interactive-editor` (local, not pushed)

## Implemented functionality

- **Asset workspaces (FR-EDIT-04, D-20):** the owner opens an asset's workspace from asset detail ("Open in editor"). The first open copies the current version's files; later opens return the same workspace. Saving writes the whole draft set (files and empty folders) under a revision check: a stale save returns 409 and an unchanged set is a no-op. Saving never creates a version, and versions are never changed. Reset replaces the drafts with the current version's files. When a newer version exists, the editor says so and offers Reset.
- **Reusable `WorkspaceEditor` (FR-EDIT-01):** one lazy-loaded component (`src/components/workspace-editor/`) with:
  - explorer, tabs and code surface
  - a preview placeholder labelled Phase 4
  - a problems panel (Console labelled Phase 4)
  - resizable and collapsible panels

  It takes its data and callbacks as props, so Scratch (Phase 5) can reuse it.
- **Explorer:**
  - create, rename and delete files and folders, with nested folders and empty folders kept
  - validation that mirrors the server's path rules and rejects names already used (ignoring case)
  - a confirmation before delete
  - a keyboard tree (arrows, Home/End, F2 rename, Delete)
- **Monaco (FR-EDIT-02, D-18):**
  - `@monaco-editor/react` on the local `monaco-editor` bundle, with same-origin workers and no CDN
  - one model per file at `file:///workspace/<path>`, so imports between files resolve
  - React types fed to the TypeScript worker
  - TypeScript diagnostics listed in the problems panel, where clicking one jumps to its position
  - Monaco's own folding, search/replace, go to definition, references, rename and formatting
  - the theme follows the app's light/dark mode
- **Tabs:** unsaved dots on tabs and in the tree. Closing a dirty tab keeps its buffer.
- **Toolbar and shortcuts (FR-EDIT-03):**
  - Save, Format, Undo/Redo and Find
  - Run, disabled with "Phase 4"
  - panel toggles
  - Download, which saves the active file (D-24)
  - Reset, with a confirmation
  - editor settings: font size, tab size, word wrap, minimap (D-22)

  Ctrl+S, Ctrl+Shift+F and Ctrl+P (quick open) work anywhere in the editor; Monaco forwards them when it has focus. Ctrl+Enter is reserved for Run and does nothing.
- **Restore (D-19, D-21):** open tabs, the active file, panel sizes and collapsed state, and the settings are saved on the server (debounced 1.5 s, with the last change sent on leave) and restored on reopen. Nothing is kept in browser storage. Session writes skip the audit trail.
- **Guards:** a warning before leaving with unsaved drafts. A save conflict offers to reload the saved drafts.

## Files

| Area | Main files |
|---|---|
| Domain | `Domain/Workspaces/EditorWorkspace.cs` (`EditorWorkspace`, `WorkspaceFile`, `WorkspaceFolder`, `WorkspaceSession`) |
| Use cases | `Application/Features/Workspaces/{WorkspaceService,WorkspaceDraft,WorkspaceDtos}.cs`; `Versions/VersionSnapshot.BuildFiles` is now shared, so drafts and versions use the same file rules |
| Persistence | `Configurations/WorkspaceConfigurations.cs`, `AppDbContext.cs` (jsonb on Postgres only), `Auditing/AuditInterceptor.cs` (redacts session/settings JSON), migration `AddWorkspaces` |
| API | `Controllers/WorkspacesController.cs` |
| Frontend API | `src/api/workspaces/` (5-file split), `constants/endpoints.ts` |
| Editor | `src/components/workspace-editor/` (`workspace-editor`, `workspace-store`, `editor-toolbar`, `editor-tabs`, `quick-open-dialog`, `diagnostics-panel`, `editor-settings-dialog`, `panel-layout`, `use-editor-shortcuts`, `editor-surface`, `explorer/`, `monaco/`), `components/ui/resizable.tsx` |
| Page and route | `src/pages/assets/workspace/index.tsx`, route `/assets/$slug/workspace`, "Open in editor" on asset detail |
| Shared | `src/utils/{asset-path,language-map,workspace-tree}.ts`, `src/hooks/use-document-dark.ts`, `--warning` colour token |
| Tests | `backend/tests/CodeAtlas.IntegrationTests/WorkspaceTests.cs`; `src/test/components/workspace-editor/…`, `src/test/utils/workspace-tree.test.ts`, `src/test/pages/assets/asset-workspace.test.tsx` |

## Architectural decisions

The following were added to `docs/ai/registers.md`:

- **D-18:** Monaco through `@monaco-editor/react` on the local bundle, lazy, with no CDN.
- **D-19:** `react-resizable-panels`; the layout is stored as `{ panelId: percent }`.
- **D-20:** one asset workspace per asset; whole-set draft saves with a revision check; Reset.
- **D-21:** session writes are unaudited UI state.
- **D-22:** settings live in `EditorWorkspace.SettingsJson`.
- **D-23:** empty folders are stored in a new `WorkspaceFolder` table.
- **D-24:** Download saves the active file only.

**Deviation from the plan:** the plan said a session write would reject tabs that name unknown files. The server drops them instead. The debounced session write can reach the server before the draft save that creates a file, and rejecting it would lose the whole session. Unknown paths are still never stored, and a test covers this.

Owner choices (2026-12-01): the Monaco wrapper, the panel library and the active-file Download. The libraries `monaco-editor`, `@monaco-editor/react` and `react-resizable-panels` were installed with approval.

## Database changes

One additive migration, `AddWorkspaces`. It was reviewed: only `CreateTable` and `CreateIndex` (the drops are in `Down` only), and the drift check shows no pending changes for either context.

| Table | Notes |
|---|---|
| `EditorWorkspace` | `Revision` is a concurrency token; filtered unique `AssetId` among active rows; `SettingsJson` is jsonb on Postgres |
| `WorkspaceFile` | UQ (workspace, path); `SizeBytes`, `Sha256`; `Content` redacted in the audit log |
| `WorkspaceFolder` | new (D-23); UQ (workspace, path) |
| `WorkspaceSession` | UQ (workspace, user); `OpenTabsJson`/`LayoutJson` are jsonb on Postgres |

Every table has its own surrogate key, `Uid` and the audit columns. ERD `codeatlas.md` is now v2.1 (Set 3).

## API changes

See `docs/architecture/api.md` § Phase 3. All of these are owner only:

- `POST /assets/{uid}/workspace`
- `GET /workspaces/{uid}`
- `PUT /workspaces/{uid}/files`
- `PUT /workspaces/{uid}/session`
- `POST /workspaces/{uid}/reset`

The planned `/workspaces` list and create-from-template endpoints moved to Phase 5 (Scratch).

## Tests performed (2026-12-01, this machine)

| Check | Result |
|---|---|
| `dotnet build` / `dotnet test --solution backend/CodeAtlas.slnx` (SQLite) | 130 passed, 0 failed (12 new) |
| `ef migrations has-pending-model-changes` (App, Logs) | no changes |
| `npm run ci:check`, `npm test`, `npm run build` | pass; 93 tests in 17 files (32 new) |
| Build output | Monaco is a separate lazy chunk (`monaco-pane`, 5.4 MB, 1.2 MB gzip) plus one chunk per worker. The entry chunk is unchanged (437.8 kB against 437.4 kB in Phase 2). Vite warns about the large lazy chunk, as expected |
| `npm run check:compliance` | clean; review notes only (router "layout only" stand-in; pure-logic tests without role queries) |
| `npm run check:leaks` (private list) | clean |
| `npm audit --omit=dev` | 0 vulnerabilities. The 3 dev-only advisories (`@vitest/mocker`, `tinypool`) come from the pinned Vitest 3.x toolchain, not this phase |
| HTTP smoke on SQLite (fresh database) | 12/12 (listed below) |

The smoke run checked:

- open from 1.0.1, and a 401 for visitors
- saving 3 files across nested folders plus an empty folder
- a session write, then a reload that returns the same files, tabs, active file, layout and settings (the exit criterion, server side)
- a stale revision returns 409
- drafts create no version
- a newer version shows as `currentVersion`
- Reset copies 1.1.0 and drops the drafts

**The exit criterion in the UI** ("open an asset, edit several files, save, reload restores tabs and layout") is covered by component tests that run the real editor shell, store and page with a plain textarea surface: `asset-workspace.test.tsx` restores tabs, the active file and the collapsed explorer from the server response, and `workspace-editor.test.tsx` covers the save and session flows.

## Known limitations

- **Not verified here:** Monaco in a real browser (model URIs, IntelliSense across files, React types, workers, theme). jsdom cannot run Monaco and no browser was available in this session. A manual click-through is still to do.
- **Not verified here:** Postgres (the `jsonb` columns, the filtered unique index, the concurrency token) is checked only by GitHub CI after a push (R-03).
- In jsdom the panel library cancels pointerdown on zero-size boxes, so the tests focus fields directly. This does not happen in a browser, but it is unverified until the click-through above.
- Renaming a file gives its Monaco model a new URI, so undo history for that file starts fresh.
- While Monaco has focus, its own chords (Ctrl+K …) take precedence over the app's Ctrl+K palette.
- The Phase 2 content editor still creates versions directly; the Phase 6 version UI replaces that flow. The workspace and the content editor are separate: a version saved from the content editor shows in the workspace as "newer version, Reset to load it".
- The production build needs about 2–4 GB of Node heap: Vite re-bundles the TypeScript compiler for Monaco's TS worker. `npm run build` sets `--max-old-space-size=4096`. CI's first run hit the ~2 GB default and ran out of memory; this was reproduced locally with a 2 GB cap and passes with 4 GB.
- Only React's types are available to TypeScript. Imports of other npm packages show "cannot find module" until Phase 4 decides the dependency allow-list.

## Remaining work

Phase 4 (Execution and preview), per `roadmap.md` and its scope details. Ask Q-01 (hosted or self-hosted Sandpack bundler) first. To reach `development`: push and open the PR when the owner says so, then confirm the Postgres CI jobs and do a browser click-through of the editor.
