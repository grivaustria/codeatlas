# Registers: risks, decisions, open questions

> Owner: repo owner. Update when: a risk is found or closed, a decision is made, a question is raised or answered. IDs are stable; never reuse one.

## Risks

| ID | Risk | Where | Rule the AI must follow | Status |
|---|---|---|---|---|
| R-01 | Work/employer code, names or domain terms enter the library through the seed backlog | `docs/ai/plans/seed-backlog.md`, all assets | Rewrite work-derived patterns from scratch with generic names; run `npm run check:leaks` before every commit | Open |
| R-02 | Stored code executed in the app context (XSS, token theft) | preview, docs rendering | Code is data: render as text; run only in a separate-origin sandbox without `allow-same-origin`; never post tokens into frames | Open |
| R-03 | No local Docker/Postgres on the dev machine: Postgres-only behaviour (jsonb, migrations) untested locally | backend | Run integration tests on SQLite locally and on Postgres in CI; report Postgres checks as not verified until CI or Docker runs them | Open |
| R-04 | Imported personal-project source still carries project names, content or private references | `seed/` | Generalise names and props while importing; read every seed asset before committing; `npm run check:leaks` | Open |
| R-05 | Preview code (including Private assets) and dependency fetching go to CodeSandbox's hosted bundler origin (Q-01, D-25) | preview | Keep previews on a separate origin only; never post tokens or app data into the frame; switch `VITE_SANDPACK_BUNDLER_URL` to a self-hosted bundler if third-party exposure becomes unacceptable | Open |
| R-06 | `@codesandbox/nodebox` (via `@codesandbox/sandpack-react`) is under the Sustainable Use License: non-commercial or internal use only | `package-lock.json`, preview | Accepted while CodeAtlas is non-commercial (D-53); any commercial plan reopens this before it ships | Accepted |
| R-07 | No retention period or purge for audit IPs/device names and `logs.AuditLog` | every `AuditableEntity` table, `logs` schema | Don't add new personal-data columns without an inventory row and retention; purge job planned (`plans/legal-program.md` Phase 4) | Closed 2026-12-02: daily `RetentionService` (30 days); host log retention still set at deploy (Q-02) |
| R-08 | Public assets carry no licence or copyright notice; visitors copy code without stated terms | asset pages | Don't assign licences automatically; Public requires an owner-confirmed licence once Phase 3 lands | Closed 2026-12-02: Public needs a licence and notice (Phase 3a); every ZIP and npm download carries LICENSE and the npm licence field (Phase 3b) |

## Decisions

| ID | Decision | Date | By (role) | Notes |
|---|---|---|---|---|
| D-01 | Single owner edits; anonymous visitors read Public assets only | 2026-11-30 | owner | `docs/architecture/security.md` |
| D-02 | Build on the `_ai-harness` v1.6.0 foundation packs; improve foundations in the kit, not here | 2026-11-30 | owner | |
| D-03 | TanStack Router (code-based) for routing | 2026-11-30 | owner | brief named no router; same as the frontend foundation |
| D-04 | Modular monolith: Domain / Application (feature folders) / Infrastructure / Api | 2026-11-30 | owner | brief §8 |
| D-05 | Asset versions are immutable; restore creates a new version | 2026-11-30 | owner | brief §6 |
| D-06 | Stored code is untrusted data; the API never compiles or executes it | 2026-11-30 | owner | brief §11 |
| D-07 | `jsonb` only for genuinely dynamic data (property schemas, layouts, example I/O); configured on Postgres only so SQLite tests still run | 2026-11-30 | owner | |
| D-08 | Frontend keeps the harness React layout (`src/api/<module>`, `src/pages/…`) instead of `src/features/<f>`, so compliance rules apply unchanged | 2026-11-30 | owner | mapping in `docs/architecture/frontend.md` §1 |
| D-09 | Asset types, technologies and categories are anonymous-readable reference data; asset reads filter to Public for anonymous viewers on the server | 2026-11-30 | owner | |
| D-10 | Integration tests run on SQLite in memory locally and on Postgres 17 in CI (`TEST_POSTGRES`) | 2026-11-30 | owner | R-03 |
| D-11 | Seed content: real source only from personal projects; work-derived patterns only as generic rewrites | 2026-11-30 | owner | R-01 |
| D-12 | View counts are bumped by `POST /assets/{uid}/view` (once per detail-page visit) with a direct update: no audit row, `UpdatedAt` unchanged, so a view never counts as a modification. Counters are exempt from NFR-DATA-01 auditing; anonymous calls only for Public assets, rate limited | 2026-11-30 | owner | FR-LIB-08 |
| D-13 | A version is a full immutable snapshot (files, docs, examples, dependencies); every save creates a new version with an owner-chosen bump (patch preselected). Metadata and tags are not versioned. Current = latest; `Asset.CurrentVersionId` points to it. Stale `baseVersion` → 409, no change → 400 | 2026-11-30 | owner | FR-VER-01/02, D-05 |
| D-14 | Helper/hook specifics use the existing child tables; documentation sections = the nine of FR-DOC-01 plus `api` (parameters, return type, type definitions) and `edgeCases`. Unit tests are `*.test.*`/`*.spec.*` files shown as text until Phase 4; input/output examples in `AssetExample` JSON | 2026-11-30 | owner | FR-LIB-05/06 |
| D-15 | Markdown rendered with react-markdown (raw HTML skipped) + rehype-sanitize; code rendered as React text tokens with prism-react-renderer; no `dangerouslySetInnerHTML` | 2026-11-30 | owner | replaces DOMPurify in `security.md`; libraries approved by the owner |
| D-16 | Anonymous visitors see only tags used by active Public assets, and no dependencies on assets they cannot read | 2026-11-30 | owner | extends D-09 |
| D-17 | Seed content lives in `seed/`, imported by a seeder that runs only when `Seed:ContentPath` is set; idempotent by slug; provenance recorded per asset; all seeded assets Private | 2026-11-30 | owner | FR-LIB-09, R-04 |
| D-18 | Monaco via `@monaco-editor/react` with `loader.config({ monaco })` on the bundled `monaco-editor`; workers are Vite `?worker` imports; no CDN; lazy chunk on the workspace route only; React types fed to the TS worker from `@types/react` (`?raw`) | 2026-12-01 | owner | NFR-PERF-02, FR-EDIT-02 |
| D-19 | Resizable/collapsible panels with `react-resizable-panels` through `components/ui/resizable.tsx`; sizes and collapsed flags serialized to `WorkspaceSession.LayoutJson` | 2026-12-01 | owner | FR-EDIT-01 |
| D-20 | One asset workspace per asset (owner only), created on first open from the current version (`BaseVersionId`); save writes the whole draft set with a `revision` check (stale 409, unchanged = no-op 200); removed draft files/folders are hard-deleted; versions never touched; Reset re-copies the current version; limits as the version snapshot plus 100 folders | 2026-12-01 | owner | FR-EDIT-04; versions from a workspace are Phase 6 |
| D-21 | Session writes (tabs, active file, layout, settings) are UI state: client-debounced (1.5 s) and written with `ExecuteUpdateAsync`, no audit row; first insert audited; tabs of files not saved yet are dropped, never stored | 2026-12-01 | owner | same exemption as D-12 |
| D-22 | Editor settings (font size, tab size, word wrap, minimap) live in `EditorWorkspace.SettingsJson` and are saved with the session write | 2026-12-01 | owner | ERD |
| D-23 | Empty folders stored in `WorkspaceFolder` (Path, UQ per workspace); folders holding files are derived from file paths; ERD v2.1 adds it and `EditorWorkspace.Revision` | 2026-12-01 | owner | |
| D-24 | Toolbar Download saves the active file only; a ZIP export arrives with Phase 7 import/export | 2026-12-01 | owner | FR-EDIT-03 |
| D-25 | Q-01 answered: hosted Sandpack bundler; optional `VITE_SANDPACK_BUNDLER_URL` (empty = Sandpack's hosted default) so a self-hosted bundler can replace it; a bundler URL on the app's own origin is refused | 2026-12-01 | owner | R-05 |
| D-26 | Preview templates `react-ts`, `vanilla-ts` (helpers/snippets, output in Console) and `static` (HTML/CSS/JS through Sandpack's static client): every preview runs on a separate origin, no in-app `srcdoc` frame; `EditorWorkspace.Template` keeps the owner's choice, inferred from the files when null | 2026-12-01 | owner | FR-RUN-01/02 |
| D-27 | Preview entry convention: `react-ts` mounts the default export of `preview.tsx`, `src/preview.tsx`, `App.tsx` or `src/App.tsx` through a generated entry; `vanilla-ts` runs `index.ts`, `src/index.ts`, `main.ts` or `index.js`; `static` needs `index.html`; no entry = a hint with "Create preview file" | 2026-12-01 | owner | |
| D-28 | Allow-list = `PreviewDependency` table (Template, PackageName, VersionRange), seeded defaults, owner-editable in Settings; preview dependencies are the bare imports found in the files that are on the template's list; other imports are reported as problems and never given to the bundler | 2026-12-01 | owner | Tailwind via the npm package `@tailwindcss/browser`, no CDN script |
| D-29 | Production-only CSP `<meta>` (Vite plugin): `script-src 'self'` + theme-script hash, `frame-src` = bundler origins only, `connect-src 'self'` + API origin, `worker-src 'self'`, `object-src 'none'`, `style-src 'self' 'unsafe-inline'` (Monaco/Radix/Sandpack inject styles); no CSP in dev (HMR) | 2026-12-01 | owner | |
| D-30 | Preview isolation is enforced and tested by configuration (separate-origin guard, preview files = workspace files + generated entry only, no app `postMessage`); the real-browser escape test is a Phase 8 Playwright test | 2026-12-01 | owner | R-02, R-05 |
| D-31 | `AssetProperty` rows belong to a version like docs and examples: `VersionInput.Properties` joins the snapshot and its fingerprint, so a schema change is a new version (edited in Edit content); replaces the planned `PUT …/versions/{v}/properties`, reads come with the version detail | 2026-12-01 | owner | FR-RUN-01, D-05, D-13 |
| D-32 | Property kinds and `SchemaJson`: `string {maxLength?, multiline?}`, `number {min?, max?, step?}`, `boolean`, `select {options}`, `multiselect {options}`, `color` (`#rrggbb`), `object`, `array {itemKind?: string/number/boolean}`; `Name` is a JS identifier, unique per version, at most 40 properties; the default must satisfy the kind and schema; object/array controls are validated JSON text | 2026-12-01 | owner | D-07 (jsonb on Postgres only) |
| D-33 | Props reach the preview as data: the generated React entry imports a generated `/__codeatlas/props.json` and renders `<Preview {...props} />`; a control change rewrites only that file; values are never evaluated as code; only `react-ts` uses props | 2026-12-01 | owner | D-30 |
| D-34 | Viewport presets Full, Desktop 1280, Laptop 1024, Tablet 768, Mobile 375: only the frame width changes (horizontal scroll when the panel is narrower); kept while the page is open | 2026-12-01 | owner | FR-RUN-05 |
| D-35 | Scratch projects are `EditorWorkspace` rows with Kind `scratch` and no asset: created with a name, template and starter files; listed, renamed, archived and restored; no Reset | 2026-12-01 | owner | FR-SCR-01 |
| D-36 | Promote is an explicit owner action on the saved revision: in one transaction it registers the asset (usual asset fields) with version 1.0.0 = the saved drafts and turns the workspace into that asset's workspace (files, template and tabs kept); scratch is never auto-registered | 2026-12-01 | owner | FR-SCR-02 |
| D-37 | Configuration export: Download JSON `{asset, version, props}` and Copy JSX (`<AssetName prop={…} />`, values as JSON literals) | 2026-12-01 | owner | |
| D-38 | Create a version from the editor workspace: `POST /workspaces/{uid}/versions {revision, bump, changeDescription}` (asset workspaces only); the snapshot is the workspace's saved files plus the base version's docs, examples, dependencies and properties; needs base = current version (else 409, Reset first) and the saved revision (else 409); unchanged = 400; the workspace's base moves to the new version, drafts stay | 2026-12-01 | owner | FR-VER-01 |
| D-39 | Files are edited only in the editor workspace: Edit content drops its Files part and sends the current version's files unchanged; it keeps docs, examples, dependencies and properties | 2026-12-01 | owner | |
| D-40 | A change description (1–1000 characters, trimmed) is required on every owner-created version (Edit content, editor, restore); registration, promote and the seeder keep their fixed texts; existing versions are untouched | 2026-12-01 | owner | |
| D-41 | Restore: `POST /assets/{uid}/versions/{version}/restore {bump, changeDescription}` copies that version's full snapshot into a new current version with `RestoredFromVersionId`; identical to current = 400; old versions never change | 2026-12-01 | owner | FR-VER-03 |
| D-42 | Compare: `GET /assets/{uid}/versions/compare?from=&to=` returns entries for files, doc sections (`docs/<section>.md`) and properties (`properties.json`, canonical JSON) with status added/removed/modified/unchanged and both texts; same visibility as version reads; the UI shows a side-by-side diff with Monaco's DiffEditor (already bundled, no new library) | 2026-12-01 | owner | FR-VER-03 |
| D-43 | Import is stateless: `POST /imports/preview` (multipart, owner) reads the upload in memory and returns what it found without writing; `POST /imports` takes the same upload plus the confirmed choices, validates everything again and registers; no upload storage | 2026-12-01 | owner | FR-IO-01 |
| D-44 | Import formats: single source files (one asset), a ZIP project (one asset, or several when it is a CodeAtlas export with `codeatlas.json` manifests), a JSON manifest; every asset passes the `VersionSnapshot` rules and registers at 1.0.0 "Imported"; all or nothing | 2026-12-01 | owner | FR-IO-01 |
| D-45 | ZIP limits: upload <= 10 MB (`[RequestSizeLimit]` on import only), <= 500 entries, <= 20 MB uncompressed counted while reading, ratio <= 100 per entry; the whole archive is rejected for `..`, absolute or drive paths, backslashes, symlinks or nested archives; entries with other extensions, binary (non-UTF-8 or NUL) content, unsupported path characters, over 256 KB or in generated folders (`node_modules`, `.git`, `bin`, `obj`, `dist`, …) are skipped with a warning; a header that lies about the size cannot expand past it; nothing extracted to disk | 2026-12-01 | owner | NFR-SEC-02 |
| D-46 | Export format = import format (`codeatlas.json` with examples, properties, dependencies and tags inline, plus `files/` and `docs/<section>.md`): one version (same visibility as version reads), a workspace's saved files (owner; toolbar Download ZIP, D-24), a collection (owner, one folder per asset), docs only (`?part=docs`) | 2026-12-01 | owner | FR-IO-02 |
| D-47 | Execution queue: `ExecutionJob`/`ExecutionResult`; owner-only runs; the API only enqueues and reads; the worker claims with a conditional update on `Status = queued` (both providers); at most 3 queued or running jobs per user (429) | 2026-12-01 | owner | FR-RUN-04 |
| D-48 | Worker isolation: docker CLI (no client library), one `--rm` container per job with `--network none --read-only` (tmpfs `/work` and `/tmp`), `--user 10001`, `--cap-drop ALL`, `no-new-privileges`, `--pids-limit`, `--memory` = `--memory-swap`, `--cpus`, `nofile` 256, no mounts; files in as a tar on stdin; fixed script with the entry as `$1`; wall-clock timeout or Cancel removes the container; stdout/stderr capped at 1 MB each. Limits per runtime: dotnet 120 s, 1024 MB, 2 CPUs, 512 pids (the compiler needs them); python and sql 15 s, 256 MB, 1 CPU, 64 pids | 2026-12-02 | owner | FR-RUN-04 |
| D-49 | Runtimes are data (`RuntimeCatalog`), on pinned official images, no custom images: `dotnet` (`mcr.microsoft.com/dotnet/sdk:10.0`, a generated `run.csproj` over every `.cs` file and an empty NuGet.config, so nothing is downloaded), `python` (`python:3.13-slim`, `main.py` or the single `.py`), `sql` (the same image; a fixed runner executes `main.sql` or the single `.sql` on a fresh in-memory SQLite database and prints result sets). Inferred from the files: one of C#, Python or SQL and no web files (those preview in the browser) | 2026-12-02 | owner | FR-RUN-04 |
| D-50 | npm package first cut (`docs/architecture/npm-packages.md`): `GET /assets/{uid}/versions/{v}/npm-package` returns a deterministic source `.tgz` (`@codeatlas/<slug>`, the asset version, `"private": true`, entry `index.ts(x)` or the single source file, react/react-dom as peers, npm dependencies, README from the docs) for component, hook and helper assets on React or TypeScript; same visibility as version reads; built as data in the API, never compiled; no publishing; a compiled build in the worker is designed, not built | 2026-12-02 | owner | FR-IO-03 |
| D-51 | Approved one-off addition to the do-not-touch `src/api/client.ts`: `apiDownload(path, fallbackName, options)` returns `{ blob, fileName }` with the same auth and refresh as `apiRequest`; errors still arrive as the JSON envelope (`ApiError`). Raw `fetch` stays banned elsewhere | 2026-12-01 | owner | FR-IO-02 |
| D-52 | The worker is its own process and image (`Dockerfile.worker`, docker CLI only) and reaches the host's Docker engine through its socket, which is root-equivalent: it runs on a dedicated host or VM, never next to the API or the database. Locally it needs Docker; without it every run fails with "The worker cannot start containers" | 2026-12-02 | owner | FR-RUN-04 |
| D-53 | CodeAtlas is non-commercial; the `nodebox` Sustainable Use License is accepted on that basis and recorded as an exception; any commercial plan reopens R-06 | 2026-12-02 | owner | Q-03 |
| D-54 | Default licence for the owner's assets and the app: all rights reserved (proprietary); other licences only per asset, chosen by the owner | 2026-12-02 | owner | Q-04 |
| D-55 | Legal pages name the owner as an individual operator with the owner's contact email; governing law Philippines [CONFIRM: legal]; logs and audit IP/device data kept one month | 2026-12-02 | owner | Q-05, R-07 |
| D-56 | Only the owner publishes: no complaint form, queue or admin UI; complaints by email, handled by a written procedure with Private/archive as the restriction tools and the audit log as the trail | 2026-12-02 | owner | Q-06 |
| D-57 | Legal pages are static content in the SPA (no database, no admin editing); changes ship as code with a new version and date | 2026-12-02 | owner | Q-07 |

## Personal data inventory

Every kind of personal data the product holds (`docs/ai/legal-compliance.md` §4.2). No row, no column. The privacy notice is written from this table.

| ID | Data | Where stored | Purpose | Legal basis | Retention → then | Shared with |
|---|---|---|---|---|---|---|
| PD-01 | Owner account (email, display name, password hash) | `app.AppUsers`, `app.RefreshTokens` (hashed) | Sign-in | <contract / legitimate interests> [CONFIRM: legal] | Account life → deleted | None |
| PD-02 | IP address, device name (audit columns `DeviceName`, `IPAddress`; `logs` schema) | every `AuditableEntity` table, `logs.*` | Security, audit | <legitimate interests> | One month (D-55) → cleared daily by `RetentionService` (audit IP/device nulled, `logs.AuditLog` rows deleted) | <none> |

## Third-party code and assets

Copied or vendored code, fonts, icons, images, data sets and their licences (`legal-compliance.md` §1, §3). Package dependencies are tracked by `check:licenses`, not here.

| ID | What | Location | Source (URL @ version) | Licence | Obligations met |
|---|---|---|---|---|---|
| TP-01 | Licence texts (MIT template, Apache-2.0, GPL-3.0-or-later), verbatim | `backend/src/CodeAtlas.Application/Features/Licenses/Texts/` | SPDX License List data `spdx/license-list-data` @ tag `v3.29.0`, `text/` (checksums in `SOURCE.md`, guarded by `LicenseTextsTests`) | Each text permits verbatim copies (the GPL says so expressly); `[CONFIRM: legal]` | Never edited; only MIT's copyright template line is filled at export time |
| TP-02 | Licence texts for seven bundled packages that ship none (`@open-draft/deferred-promise`, `@stitches/core`, `intersection-observer`, `react-devtools-inline`, `react-remove-scroll-bar`, `static-browser-server`, `strict-event-emitter`) | `scripts/notices/` | Each package's upstream repository (source line at the top of each file, fetched 2026-12-02); W3C, Apache-2.0 and MIT texts from SPDX `v3.29.0` where upstream published none | The packages' own licences (MIT, Apache-2.0, W3C) | Used only in `public/third-party-notices.txt`; delete an override when its package ships its own licence file |

## Open questions

The SessionStart hook prints every row whose last column is `Yes`.

| ID | Open question | Owner (role) | Blocking? |
|---|---|---|---|
| Q-01 | Preview bundler: Sandpack's hosted bundler or self-hosted (Phase 4)? Answered 2026-12-01: hosted, URL configurable (D-25) | owner | No |
| Q-02 | Hosting target for the API and database (Phase 8)? | owner | No |
| Q-03 | Will CodeAtlas ever be commercial? Answered 2026-12-02: non-commercial (D-53) | owner | No |
| Q-04 | Default licence for Public assets and the app? Answered 2026-12-02: all rights reserved (D-54) | owner | No |
| Q-05 | Identity, contacts, governing law, log retention? Answered 2026-12-02: the owner, as an individual, with the owner's name and email (only in the legal pages); logs kept one month (D-55). Governing law not stated: Philippines assumed, [CONFIRM: legal] | owner | No |
| Q-06 | Will anyone other than the owner publish? Answered 2026-12-02: no, owner only (D-56) | owner | No |
| Q-07 | Legal pages static or editable in the app? Answered 2026-12-02: static (D-57) | owner | No |
