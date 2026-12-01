# Phase 4 — Execution and preview: report

> **Status:** Done (pending owner review) · **Date:** 2026-12-01 · **Owner:** repo owner · Merged as PR #4 (rebase); CI green on SQLite and Postgres

## Implemented functionality

- **Live preview in the editor (FR-RUN-01/02):**
  - The editor's right panel shows the current buffers, saved or not, in Sandpack's frame on the bundler's separate origin.
  - Edits refresh the preview after about half a second. With "Refresh the preview on every edit" turned off (editor settings), only Run refreshes.
  - **Run** (button or Ctrl+Enter) restarts the preview.
- **Three templates (D-26):** chosen in the toolbar, or "automatic", which infers from the files.
  - **React (TypeScript):** renders the default export of `preview.tsx`, `src/preview.tsx`, `App.tsx` or `src/App.tsx`.
  - **TypeScript (console):** runs `index.ts` (or `src/index.ts`, `main.ts`, `index.js`); its output goes to the Console.
  - **HTML / CSS / JS:** shows `index.html` through Sandpack's static client.

  With no entry file, the panel explains the convention and offers **Create preview.tsx** (or `index.ts` / `index.html`) (D-27). The chosen template is saved on the workspace.
- **Console, diagnostics and status (FR-RUN-03):**
  - The bottom panel now has **Problems | Console** tabs and a preview status chip (loading, running, ready, timed out, error).
  - Problems lists Monaco's diagnostics, preview compile and runtime errors, and imports that are not on the allow-list.
- **Dependency allow-list (D-28):**
  - Stored in a `PreviewDependency` table, per template, with seeded defaults:
    - **React:** react, react-dom, clsx, class-variance-authority, tailwind-merge, date-fns, zod, lucide-react, chart.js, react-chartjs-2, framer-motion, react-router-dom and `@tailwindcss/browser`
    - **TypeScript (console):** clsx, date-fns, zod
  - A preview gets only the packages it imports that are on its template's active list. Anything else is reported and never given to the bundler.
  - Tailwind classes work through the `@tailwindcss/browser` npm package, which the generated React entry imports. There is no CDN script.
  - The owner edits the list in **Settings → Preview packages** (add, edit, archive, restore).
- **Asset Preview tab:** enabled on asset detail. It previews the current version read-only, with Run again, status and console. Visitors see it for Public assets.
- **Isolation (D-25, D-29, D-30):**
  - Every preview runs on the bundler's origin; there is no in-app frame. A bundler URL on the app's own origin (or plain http off localhost) is refused.
  - The frame gets only the asset's files plus one generated entry. The app never posts tokens or app data into it.
  - Production builds carry a strict CSP meta (`script-src 'self'` plus the theme-script hash, `frame-src` limited to the bundler).
  - The bundler URL is configurable (`VITE_SANDPACK_BUNDLER_URL`), so a self-hosted bundler can replace the hosted one (Q-01).

## Files

| Area | Main files |
|---|---|
| Domain | `Domain/Preview/PreviewDependency.cs` (`PreviewDependency`, `PreviewTemplate`) |
| Use cases | `Application/Features/Preview/PreviewDependencyService.cs` (service and seeder), `Workspaces/WorkspaceService.SetTemplateAsync`, `Common/Text/PackageRules.cs` (npm-name and range rules, now shared with versions) |
| Persistence | `Configurations/PreviewConfigurations.cs`, migration `AddPreviewDependencies` |
| API | `Controllers/PreviewDependenciesController.cs`, `PUT /workspaces/{uid}/template` |
| Frontend API | `src/api/preview/`, `src/api/workspaces` (template mutation) |
| Preview | `src/components/preview/` (`preview-files`, `import-scan`, `bundler-config`, `preview-types`, `sandpack-frame` (lazy), `preview-panel`) |
| Editor | `workspace-editor/{editor-preview,bottom-panel}.tsx`; toolbar (Run, template), shortcuts (Ctrl+Enter), Monaco (Ctrl+Enter → Run), store (`template`, `autoRefresh`) |
| Pages | `assets/detail/_components/preview-tab.tsx`; `settings/{preview-packages,preview-package-dialog,preview-package-schema}` |
| Build | `vite.config.ts` (production CSP plugin), `src/utils/csp.ts`, `.env.example` (`VITE_SANDPACK_BUNDLER_URL`) |
| Tests | `PreviewTests.cs`; `src/test/components/preview/` (builder, scan, guard; `plain-frame.tsx`), `workspace-editor/workspace-preview.test.tsx`, `utils/csp.test.ts`, `pages/settings/preview-packages.test.tsx`, detail Preview tab test |

## Architectural decisions

The following were added to `docs/ai/registers.md`. Q-01 is answered, and R-05 is a new risk.

- **D-25:** hosted bundler, URL configurable, same origin refused.
- **D-26:** three templates, all on a separate origin; the template is stored on the workspace.
- **D-27:** the entry file convention.
- **D-28:** the allow-list table; imports are checked against it.
- **D-29:** the production CSP.
- **D-30:** isolation tested by configuration; the browser escape test comes in Phase 8.
- **R-05:** preview code goes to CodeSandbox's origin.

Owner choices (2026-12-01):
- the hosted bundler
- the Sandpack library
- the allow-list in the database with a Settings UI
- the default packages, with Tailwind through npm and no CDN
- the static client for HTML
- configuration-level isolation tests now

## Database changes

One additive migration, `AddPreviewDependencies`. It was reviewed: only `CreateTable` and `CreateIndex` (the drop is in `Down`), and the drift check shows no pending changes for either context. `PreviewDependency` has its own surrogate key, `Uid` and the audit columns, plus an active-filtered UQ on (Template, PackageName). `EditorWorkspace.Template` already existed. ERD is now v2.2 (Set 4).

## API changes

See `docs/architecture/api.md` § Phase 4:
- `GET /preview-dependencies` (anonymous: active entries only)
- owner `POST`, `PUT`, archive and restore
- `PUT /workspaces/{uid}/template`

The workspace DTO gains `template`.

## Tests performed (2026-12-01, this machine)

| Check | Result |
|---|---|
| `dotnet build` / `dotnet test` (SQLite) | 136 passed (6 new) |
| `ef migrations has-pending-model-changes` (App, Logs) | no changes |
| `ci:check`, `npm test`, `npm run build` | pass; 116 tests in 21 files (23 new) |
| Build output | Sandpack is a lazy chunk (`sandpack-frame`, 628 kB); the entry chunk is unchanged (438 kB). `dist/index.html` carries the CSP meta, and the theme-script hash matches the built script |
| `check:compliance`, `check:leaks` | clean |
| `npm audit --omit=dev` | 0 vulnerabilities (Sandpack added 49 packages) |
| HTTP smoke on SQLite (fresh database) | 10/10 (listed below) |

The smoke run checked:

- the seeded lists are readable anonymously
- an anonymous write returns 401
- owner add, a duplicate 409, an invalid name 400, and an archived entry hidden from visitors
- a workspace template set and reloaded, and an unknown template 400

**The exit criterion "preview updates on edit"** is covered by `workspace-preview.test.tsx`, which runs the real editor, store, builder and panel with a plain frame: an edit reaches the frame; with auto refresh off it waits for Run; Ctrl+Enter restarts. **"The frame cannot read the app"** is covered by configuration tests: a same-origin bundler is refused, the frame's input holds only workspace files plus the generated entry, and the CSP limits frames to the bundler.

**Process slip:** commit `2e3d25e` was made while `ci:check` reported an unused parameter in a new test (my command did not stop on the failed gate). It was fixed in the next commit, `56c6635`. The tests themselves passed.

## Known limitations

- **Not verified here:** a live preview in a real browser: the hosted bundler, console capture, the static client, Tailwind through `@tailwindcss/browser`, and the production CSP with Sandpack, Monaco and Radix. No browser was available in this session; a click-through is still to do. The CSP could block something these libraries need; if so, the browser console names the directive.
- **Not verified here:** the real cross-origin escape test (Phase 8, Playwright, owner decision). Postgres was verified by PR #4's CI after one test fix (a seeded-defaults assertion assumed no other test had added entries to the shared database).
- Preview code for Private assets is sent to CodeSandbox's hosted bundler (R-05, accepted under Q-01). A self-hosted bundler removes this.
- The import scan is text based: imports built from variables (`import(name)`) are not seen. They simply fail in the preview; nothing outside the allow-list is ever added.
- Monaco's TypeScript only knows React's types, so other allowed packages still show "cannot find module" in Problems even though the preview loads them.
- Template choice in asset detail is always inferred, because versions do not store a template.

## Remaining work

Phase 5 (Configuration playground), per `roadmap.md` and its scope details. To reach `development`: push and open the PR when the owner says so, confirm CI (including Postgres), and click through a live preview in a browser.
