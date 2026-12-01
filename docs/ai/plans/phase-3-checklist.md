# Phase 3 — Interactive editor: implementation checklist

> **Status:** Done · **Date:** 2026-12-01 · **Owner:** repo owner

Scope: `roadmap.md` Phase 3 and its scope details (FR-EDIT-01…04, NFR-PERF-02). Owner decisions (2026-12-01): Monaco through `@monaco-editor/react` on the local `monaco-editor` bundle (no CDN); panels with `react-resizable-panels`; Download saves the active file only (D-18…D-24 in `docs/ai/registers.md`).

## Backend
- [x] `EditorWorkspace`, `WorkspaceFile`, `WorkspaceFolder`, `WorkspaceSession`; migration `AddWorkspaces` (jsonb on Postgres only)
- [x] Open-or-create an asset workspace from the current version (D-20)
- [x] Save drafts with `revision` (409 stale, no-op unchanged), path and limit validation
- [x] Session save without audit rows (D-21); settings in `SettingsJson` (D-22)
- [x] Reset to the current version
- [x] Integration tests

## Frontend
- [x] Libraries installed; `ui/resizable.tsx`; `src/api/workspaces/`
- [x] Workspace store, tree utilities, path schema; explorer (create, rename, delete files and folders)
- [x] Monaco pane: `file:///workspace/<path>` models, React types, diagnostics, theme (lazy, D-18)
- [x] Tabs with unsaved dots; toolbar (Save, Run disabled, Format, Undo/Redo, Find, toggles, Download, Reset, settings); Ctrl+S, Ctrl+Shift+F, Ctrl+P (Ctrl+Enter reserved)
- [x] Preview placeholder (Phase 4) and bottom panel
- [x] Route `/assets/$slug/workspace`, session restore, unsaved-changes guard, stale-base banner; "Open in editor" on asset detail
- [x] Tests (store, tree, explorer, toolbar, shortcuts, page restore)

## Close
- [x] All gates green; Monaco not in the entry chunk; `phase-3-report.md`; roadmap, registers, API, routes, ERD v2.1 + changelog updated
