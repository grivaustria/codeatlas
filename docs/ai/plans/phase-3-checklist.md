# Phase 3 — Interactive editor: implementation checklist

> **Status:** In progress · **Date:** 2026-12-01 · **Owner:** repo owner

Scope: `roadmap.md` Phase 3 and its scope details (FR-EDIT-01…04, NFR-PERF-02). Owner decisions (2026-12-01): Monaco through `@monaco-editor/react` on the local `monaco-editor` bundle (no CDN); panels with `react-resizable-panels`; Download saves the active file only (D-18…D-24 in `docs/ai/registers.md`).

## Backend
- [ ] `EditorWorkspace`, `WorkspaceFile`, `WorkspaceFolder`, `WorkspaceSession`; migration `AddWorkspaces` (jsonb on Postgres only)
- [ ] Open-or-create an asset workspace from the current version (D-20)
- [ ] Save drafts with `revision` (409 stale, no-op unchanged), path and limit validation
- [ ] Session save without audit rows (D-21); settings in `SettingsJson` (D-22)
- [ ] Reset to the current version
- [ ] Integration tests

## Frontend
- [ ] Libraries installed; `ui/resizable.tsx`; `src/api/workspaces/`
- [ ] Workspace store, tree utilities, path schema; explorer (create, rename, delete files and folders)
- [ ] Monaco pane: `file:///workspace/<path>` models, React types, diagnostics, theme (lazy, D-18)
- [ ] Tabs with unsaved dots; toolbar (Save, Run disabled, Format, Undo/Redo, Find, toggles, Download, Reset, settings); Ctrl+S, Ctrl+Shift+F, Ctrl+P (Ctrl+Enter reserved)
- [ ] Preview placeholder (Phase 4) and bottom panel
- [ ] Route `/assets/$slug/workspace`, session restore, unsaved-changes guard, stale-base banner; "Open in editor" on asset detail
- [ ] Tests (store, tree, explorer, toolbar, shortcuts, page restore)

## Close
- [ ] All gates green; Monaco not in the entry chunk; `phase-3-report.md`; roadmap, registers, API, routes, ERD v2.1 + changelog updated
