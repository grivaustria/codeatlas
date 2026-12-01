# Phase 4 — Execution and preview: implementation checklist

> **Status:** In progress · **Date:** 2026-12-01 · **Owner:** repo owner

Scope: `roadmap.md` Phase 4 and its scope details (FR-RUN-01/02/03, NFR-PERF-02). Owner decisions (2026-12-01): Q-01 hosted Sandpack bundler with a configurable URL; `@codesandbox/sandpack-react` approved; allow-list in a DB table with a Settings UI; default React packages incl. Tailwind via `@tailwindcss/browser` (no CDN); HTML/CSS/JS through Sandpack's static client; isolation tested by configuration now, browser E2E in Phase 8 (D-25…D-30, R-05 in `docs/ai/registers.md`).

## Backend
- [ ] `PreviewDependency` + migration `AddPreviewDependencies`; idempotent default seeder
- [ ] `/preview-dependencies` (anonymous read of active entries, owner CRUD, archive/restore)
- [ ] `PUT /workspaces/{uid}/template`
- [ ] Integration tests

## Frontend
- [ ] Sandpack installed (lazy); `src/api/preview/`; template mutation
- [ ] `preview-files`, `import-scan`, `bundler-config` (origin guard), production CSP plugin
- [ ] Editor: live preview, Run (Ctrl+Enter), template select, auto refresh, Problems | Console tabs, status
- [ ] Asset detail Preview tab (current version, visitors on Public assets)
- [ ] Settings "Preview packages"
- [ ] Tests (builder, scan, guard, CSP, editor preview, detail tab, settings)

## Close
- [ ] All gates green; Sandpack not in the entry chunk; CSP in `dist/index.html`; `phase-4-report.md`; roadmap, registers, API, routes, security, ERD v2.2 + changelog
