# Changelog

All notable changes to this project. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/).

Each release has a frozen branch `<prefix>/vX.Y.Z` (prefix: `versioning.branchPrefix` in `scripts/harness.config.json`) that points at the released commit. Check out that branch to see or run an old version. Cut a release with `/release` (skill `release-versioning`).

## [Unreleased]

## [1.3.1] - 2026-12-14

Branch `release/v1.3.1`; the release commit is that branch's tip.

### Fixed
- The landing page header fits on one row on phones held sideways and small tablets. The search button no longer sits in the middle of the header, and "Explore the library" is no longer cut off at the right edge. The page no longer scrolls sideways where the hero's tilted type case reached past the screen edge.

## [1.3.0] - 2026-12-14

Branch `release/v1.3.0`; the release commit is that branch's tip.

### Changed
- A better layout on phones. A menu button opens the full, labelled navigation in a drawer, so pages use the whole screen width instead of sitting beside a row of unlabelled icons. Sign in and Sign out move into the drawer.
- On phones the library shows cards by default (the table is one tap away), the Documentation page shows the list or the open document with a Back link instead of both stacked, the asset tabs scroll sideways in one row, and the landing page header fits on one line.
- Buttons, links and fields in the navigation and list toolbars are at least 44 px tall on phones, so they are easier to tap.

### Fixed
- The live preview fills its whole box again, on the asset page and in the editor. It was stuck at a 160 px strip, so most of a preview had to be scrolled inside the frame.
- Console lines show formatted text: placeholders such as `%s` and `%d` are filled in from the values that follow, as a browser console does. React's error warnings used to show as `%s %s An error occurred…`.

## [1.2.0] - 2026-12-14

Branch `release/v1.2.0`; the release commit is that branch's tip.

### Added
- A landing page for signed-out visitors at `/`: what CodeAtlas is, the newest Public assets from the library, working demos of the live preview, props panel and versions (on sample data), and a 3D hero built from the logo's type case that stays still when the visitor asks for reduced motion. The signed-in owner still gets the dashboard at `/`; the owner sign-in link sits at the bottom of the page.

### Changed
- The app opens in the dark theme when there is no saved choice. The theme toggle and a saved light or system choice still win.

## [1.1.1] - 2026-12-13

Branch `release/v1.1.1`; the release commit is that branch's tip.

### Changed
- Local developer tooling (quality-gate scripts and their settings) is no longer tracked in the repository: it stays on each developer's machine and is git-ignored. The CI workflow skips those steps when the scripts aren't in the checkout. The dependency licence gate (`scripts/check-licenses.mjs`) stays tracked because the build generates the third-party notices with it; its settings move to the tracked `scripts/licenses.config.json` (exceptions and notices unchanged).
- Comments in the pull request template, ESLint config, leak guard and API types no longer point at the local-only docs.

### Fixed
- The third-party notices now include licence texts for `brotli`, `dfa` (used by the PDF export) and `isarray` (used by the Excel export), which publish none (`scripts/notices/`).

## [1.1.0] - 2026-12-13

Branch `release/v1.1.0`; the release commit is that branch's tip.

### Added
- Library sections (components, utilities, custom hooks, snippets), Tags and Categories list in a DataTable (DataTables, from AI harness 3.6): sort by clicking a column header (Name, Updated), filter from the header (Technology, Category, Tags, Status), select rows for bulk Download ZIP, Archive or Restore, export the rows to CSV, Excel or PDF, switch between table and card view, choose rows per page (10 by default) and type a page number to jump to it. The separate sort and filter dropdowns are gone. Page size and view are kept in the URL.
- Toasts confirm or explain every action on these screens (archive, restore, downloads, exports).

### Changed
- Asset page actions: Open in editor, an Edit menu (content, details), a Download menu (source ZIP, npm package, documentation ZIP), the favourite star and a More menu with Archive (asks first) or Restore. Visitors see only Download.
- Documentation: one Edit button instead of a link per section; an "On this page" list beside the text follows the section in view (a "Jump to section" list on small screens).
- Tags show as small chips (no hashtags); each opens its library section filtered by that tag.
- Loading indicators are centred: inside the table (header kept) or the card area for lists, and in the middle of the page elsewhere.
- Search waits 300 ms after typing stops (was 400 ms) and shows a spinner while it waits.
- Clickable controls show the pointer cursor.
- Frontend code style: every function is an arrow function (`const fnName = () => {}`) and every shape a `type`, enforced by ESLint (`func-style: expression`, `prefer-arrow-callback`, no `const x = function`). 402 functions converted. Only `src/components/ui/` (shadcn primitives) is exempt. No behaviour change.
- The API now deploys on Vercel instead of Render. Vercel builds it from `backend/Dockerfile` with its Container runtime when the release branch is pushed, like the web app. The `vX.Y.Z` tag workflow (`deploy.yml`) no longer pushes an image to GHCR or calls a Render deploy hook: it migrates the database, waits for the live API to report the new version and runs the smoke test. `RENDER_DEPLOY_HOOK` is no longer needed. The API version now comes from `<Version>` in `backend/Directory.Build.props`, bumped at each release with `package.json`, because Vercel builds the image without build arguments.

### Fixed
- Preview of components without a `preview.tsx` (every seeded component): it now renders the asset's main component (the file no other file imports) with the configured props and says so, instead of only asking for a preview file. The status shows Ready once the bundler finishes, instead of staying on Running, and "Nothing to preview" when there is nothing to run.
- The backend build failed on a new high-severity advisory for `Microsoft.Bcl.Cryptography` 10.0.2 (pulled in by JwtBearer); it is pinned to 10.0.16.
- The deploy's migrate step (and the end-to-end job's copy of it) now runs `dotnet run` with `--no-launch-profile`. Without it, `dotnet run` applied the committed `launchSettings.json`, which set `ASPNETCORE_ENVIRONMENT=Development`, so the step used the localhost connection string from `appsettings.Development.json` instead of `DATABASE_URL`. The README's migrate command has the flag too.

## [1.0.4] - 2026-12-06

Branch `release/v1.0.4`; the release commit is that branch's tip.

### Added
- `backend/vercel.json` for a Vercel project whose Root Directory is `backend`, which builds the API from `backend/Dockerfile` with Vercel's Container runtime. It deploys `release/v*` branches only, like the web app; the root `vercel.json` is not read when the Root Directory is `backend`.

## [1.0.3] - 2026-12-06

Branch `release/v1.0.3`; the release commit is that branch's tip.

### Changed
- Vitest 5 (was 3.2) for the frontend unit tests, which clears the remaining dev-only `npm audit` advisories (`vitest`, `@vitest/mocker`, `tinypool`). Test setup hooks no longer return a value: Vitest runs a function returned from `beforeEach` as cleanup, so `beforeEach(() => request.mockReset())` called the mock again after each test.

### Fixed
- Vercel deploys install dependencies (`installCommand: npm ci` in `vercel.json`) and run on Node 22 (`engines` `22.x`); the v1.0.2 deploy had skipped the install and failed with "Cannot find module vite". `minimatch` 11.0.10 for a dev-only advisory.

## [1.0.2] - 2026-12-06

Branch `release/v1.0.2`; the release commit is that branch's tip.

### Changed
- CI actions on their current majors, all running on Node.js 24 (GitHub is retiring the Node 20 runtime the v4 actions used): `actions/checkout` v7, `actions/setup-node` v7, `actions/setup-dotnet` v6, `actions/cache` v6, `actions/upload-artifact` v7.

## [1.0.1] - 2026-12-06

Branch `release/v1.0.1`; the release commit is that branch's tip.

### Changed
- The description of a new version is optional (Edit content, the editor's Create version, and Restore): leave "What changed? (optional)" empty and the version is created without one, shown as "—" in the history. Descriptions are still trimmed and limited to 1000 characters.
- Colour palette: the UI is no longer greyscale. Indigo is primary (buttons, links, focus ring, active nav), teal is secondary/accent (hover and selected tints) and amber stays the brand colour. Neutrals carry a faint indigo tint. New `info`, `sidebar-accent-foreground` and `syntax-*` tokens in `src/index.css`; code blocks use the syntax tokens, so numbers no longer look like errors. All text pairs meet WCAG 2.1 AA in light and dark.

### Fixed
- A local SQLite database created before a schema change no longer fails later with "no such table" (for example `License` in the licence seeder): the API now stops at startup, names the missing tables and columns, and says to delete that database file so it is recreated and reseeded. SQLite databases are created once and never migrated; Postgres is unaffected.

## [1.0.0] - 2026-12-06

Branch `release/v1.0.0`; the release commit is that branch's tip.

### Added
- Deployment (D-59, D-63): the web app on Vercel, deployed from the release branch `release/vX.Y.Z` through Vercel's Git integration; the API on Render and Postgres on Neon, deployed by `.github/workflows/deploy.yml` from the `vX.Y.Z` tag: gates, migrations first, then the API image from GHCR, waiting for `/api/health` to report the new version, then a read-only smoke test of the live URLs. A manual run is a dry run by default.
- `README.md`: what CodeAtlas is, how to run, test and deploy it, and rollback.
- Playwright end-to-end tests (`npm run e2e`) for sign-in, assets and visibility, the editor and versions, import and export, server runs being off, and the preview's isolation from the app (its code runs on the bundler's origin and cannot read the app's document or storage). Screenshots per step in `e2e/screenshots/`.
- Sign-in is also capped at 30 attempts a minute across all addresses (`RateLimiting:AuthGlobalPermitsPerMinute`), and IPv6 clients are rate-limited per /64, so guessing from many addresses is slowed too (security review, Phase 8).
- `ForwardedHeaders:ForwardLimit` (default 1) sets how many proxy hops append to `X-Forwarded-For`, so rate limits and audit IPs use the address the platform's proxy saw, not one the client wrote.
- Visitors are limited to 60 requests a minute per IP (`RateLimiting:PublicPermitsPerMinute`) on the reads that cost the most: search, compare, ZIP export and npm package. The signed-in owner is not limited.
- Server runs (C#, Python, SQL) can be switched off per deployment (`Execution:Enabled`). When off, Run in the editor explains why instead of queueing a run no worker would pick up; browser previews are unaffected.
- `vercel.json` for the web app: every route serves the app, and responses carry security headers (no framing, HSTS, nosniff, referrer and permissions policies); hashed build files are cached for a year.

- Logo: the type-case mark in the sidebar, on the sign-in page and as the favicon (light and dark), with logo files in `public/brand/` (square, horizontal and white versions; the wordmark is outlined Bricolage Grotesque, so the app loads no extra font).
- Third-party notices for the front end: `npm run notices` (run before every build and dev start) writes `public/third-party-notices.txt` with the licence and notice texts of every package in the bundle, including the build tools whose code ships, and upstream texts (`scripts/notices/`) for the seven packages that ship none. Served at `/third-party-notices.txt` and linked from the footer and the Copyright and Licensing Policy. Harness `check-licenses.mjs` updated from the kit (`--ecosystem`, `--include`, plain-text notices, overrides).
- Legal programme Phases 5–6: the owner's runbook `docs/ai/legal-procedures.md` (copyright and abuse reports, privacy requests, breach response, changing a legal page) and the programme report `docs/ai/plans/legal-program-report.md` (ten deliverables, outstanding gaps, provisions for a lawyer, pre-launch checklist).
- One-month retention (legal programme Phase 4, D-55): a daily job in the API clears the IP address and device name on audited rows last changed over 30 days ago, deletes older `logs.AuditLog` rows and deletes refresh tokens that expired over 30 days ago. Configurable under `Retention` (`Days`, `IntervalHours`, `StartupDelayMinutes`, `Enabled`). Closes R-07; the Privacy Notice's retention statement is now backed by code.
- Licence notices in downloads (legal programme Phase 3b): every ZIP export (full, docs-only, collection folder) and npm package carries a `LICENSE`: MIT with the copyright line filled in, Apache-2.0 and GPL-3.0-or-later with a notice header and the verbatim SPDX text (v3.29.0, embedded, checksum-guarded), or an "all rights reserved, no licence granted" notice. npm `package.json` gets `license` (SPDX id or `UNLICENSED`) and the README a Licence section. Import keeps `LICENSE`, `LICENCE`, `COPYING` and `NOTICE` files instead of dropping them, and re-importing an export gives no warning for its `LICENSE`.
- Asset licensing (legal programme Phase 3a): licences as read-only reference data (`GET /api/licenses`: All rights reserved, MIT, Apache-2.0, GPL-3.0-or-later); each asset carries a licence and a copyright notice; a Public asset needs all three, enforced by the server; nothing is assigned automatically (existing assets stay unlicensed and show "all rights reserved"); licence fields in Register/Edit, Promote and Import; a licence panel on the asset overview. Migration `AddLicensing` (additive).
- Legal section (legal programme Phase 2): a site footer with the copyright notice and Legal links; `/legal` and five static documents (Terms of Use, Privacy Notice, Code Usage Disclaimer, Copyright and Licensing Policy, Acceptable Use Policy) in one accessible layout with dates, version, contents and a draft notice. Drafts awaiting legal review; not yet in effect.
- Tags: create, rename, archive/restore, assign to assets, filter lists and search by tag; Tags page (Phase 2).
- Immutable asset versions: 1.0.0 on register, a new version per content save with an owner-chosen semver bump; files, documentation (11 sections), examples (with input/output JSON) and dependencies per version.
- Asset detail tabs (overview, source, documentation, examples, dependencies, tests, history), a content editor with live Markdown preview and a save-version dialog.
- Favorites, view counts, dashboard Favorites and Frequently accessed; `/search` for Ctrl+K across names, summaries, tags and docs; Documentation page.
- Seed library: 68 Private assets (35 from personal projects, 33 generic patterns) loaded by an idempotent content seeder (`Seed:ContentPath`).
- Interactive editor (Phase 3): per-asset draft workspaces with a Monaco editor (one model per file, cross-file TypeScript, React types, diagnostics), a file explorer (create, rename, delete files and folders), tabs with unsaved marks, resizable panels, a toolbar (Save, Format, Undo/Redo, Find, Download, Reset, settings) and Ctrl+S / Ctrl+Shift+F / Ctrl+P; tabs, active file, layout and settings restore from the server.
- Live preview (Phase 4): React, TypeScript-console and HTML/CSS/JS previews in Sandpack's separate-origin frame, refreshed on edit or with Run (Ctrl+Enter); Problems and Console tabs with a preview status; asset detail Preview tab; per-template npm allow-list editable in Settings → Preview packages; production CSP.
- Configuration playground (Phase 5): property schemas (8 kinds) saved with each version and edited in Edit content → Properties; live controls beside the preview (asset Preview tab and the editor's Props panel) that re-render it; responsive viewports; Download JSON and Copy JSX export; Configuration tab on asset detail.
- Scratch Workspace (Phase 5): private multi-file scratch projects in the shared editor (create from a template, rename, archive/restore, no Reset) and Promote to asset, which registers version 1.0.0 from the saved files and turns the project into the asset's workspace; sidebar item and dashboard quick action.
- Version management (Phase 6): Create version from the editor (Ctrl+Shift+S; saves the drafts, then bump and a required description); version detail pages; restore an old version as a new one ("restored from" in the history); compare any two versions (files, documentation, properties) in a side-by-side or inline diff.
- Import (Phase 7a): upload a project ZIP, a CodeAtlas export, a `codeatlas.json` or loose source files; the server checks them (hostile ZIPs rejected) and shows what it would create; adjust each candidate, then confirm to register them at 1.0.0 in one step. Sidebar item and dashboard quick action.
- Export (Phase 7a): Download ZIP and Docs ZIP for any version (visitors for Public assets), Download the project as a ZIP from the editor, and Export this page on library lists; exports re-import losslessly.
- Server-side runs (Phase 7b): Run (Ctrl+Enter) in the editor sends C#, Python and SQL projects to an execution worker that runs the saved files in a throw-away container with no network and strict time, memory, CPU and process limits; the Run tab shows status, output and errors, with Cancel. SQL runs on a fresh SQLite database.
- npm package (Phase 7c): React and TypeScript components, hooks and helpers download as a private, installable source package (`npm install ./codeatlas-<slug>-<version>.tgz`) with React as a peer dependency and a README from the docs.

### Changed
- The web app deploys from the release branch: pushing `release/vX.Y.Z` makes Vercel build and deploy it through its Git integration (`vercel.json` enables Git deployments for `release/v*` only). The Deploy workflow no longer deploys to Vercel or needs the `VERCEL_*` secrets; the `vX.Y.Z` tag still migrates Neon, deploys the API on Render and runs the smoke test.
- `README.md` documents every feature, setting, script, test suite and workflow, with the tech stack as icons.
- Backend CI has a `performance` job: with 5,000 assets on Postgres 17, the dashboard, list, search, category and tag responses must stay under 300 ms at the 95th percentile (NFR-PERF-01); the numbers go to the job summary.
- Frontend CI checks after the build that the code editor and the preview bundler stay out of the first page load (NFR-PERF-02, `npm run check:lazy`).
- Frontend CI has an `e2e` job: on Postgres 17 it runs the production `migrate` command on an empty database, then every Playwright suite.
- Visitors see a category only when it, or one of its sub-categories, holds a Public asset; categories used only by Private assets are hidden from them, as tags already were.
- Access tokens last 5 minutes instead of 15, so a token copied before sign-out stops working sooner; the app refreshes them without the user noticing.
- CI is two workflows: `frontend.yml` (jobs `build`, `gates`, `leaks`, replacing `ci.yml`, `quality-gates.yml` and `leak-guard.yml`) and `backend.yml` (unchanged).

- Every new version needs a change description (Edit content, editor, restore).
- Edit content no longer edits files: code changes go through the editor (D-39).

### Fixed
- Accessibility pass (WCAG 2.1 AA, every screen in both themes):
  - Closing a dialog returns keyboard focus to the control that opened it, instead of the page.
  - A "Skip to content" link is the first stop for keyboard users.
  - The green status colour (badges such as Current) meets contrast in the light theme.
  - The "Docs ZIP" and "Export this page" buttons' spoken names include their visible text.
- Screen readers announce the code editor as "Code of <file>" instead of a generic label.
- DOMPurify (used by the code editor) is pinned to 3.5.1 through an npm override, closing two advisories in the version the editor ships with; `npm audit --omit=dev` reports 0 vulnerabilities.
- A refresh token used by several requests at once now rotates once; the other requests count as a replay and end that session family (security review, Phase 8).
- A deployment that forgets a setting is safe: Swagger and server runs are off unless configured (Development turns both on), and malformed JSON is reported as "Invalid value." with its path instead of the parser's message naming internal types (security review, Phase 8).
- Visitors no longer see Private assets counted in a category's asset count (security review, Phase 8).
- Stage 4 review of the legal programme:
  - The third-party notices now include shadcn/ui (`src/components/ui/`, MIT; `legal.notices.vendored`) and packages' own `ThirdPartyNotices.txt` files (Monaco's embedded notices).
  - An npm package no longer contains two `LICENSE` (or `README.md`, `package.json`) entries: a stored root file with one of those names is kept as `LICENSE.upstream`, `README.upstream.md` or `package.upstream.json`.
  - A copyright holder with line breaks, control or bidirectional-text characters is refused (server and form), since it is written into LICENSE files.
  - The copyright year may be any year some time zone has reached (UTC+14), so the form and server agree on New Year's morning.
  - An asset whose licence was later deactivated can still be edited.
  - Privacy policy: the one-month limit now names the audit log; the hosting provider's logs are marked as not yet covered (Q-02); the owner's session token and the preview bundler's own browser storage are disclosed.
  - The nodebox licence exception applies to version 0.1.8 only.
- App shell at phone width (Stage 4 UI review, HIGH): below the md breakpoint the sidebar is always the 56px icon rail (labels stay for screen readers) and the collapse toggle is hidden, the search button shrinks to its icon and the content padding is 16px. At 375px the legal pages no longer scroll sideways (content 319px wide instead of 135px).
- Legal UI (Stage 4 UI review): visible focus rings and 40px tap targets on the footer links; focus rings on the legal page, table-of-contents and licence-panel links; long words and the contact email wrap on narrow screens; the Legal back link is a Breadcrumb landmark; anchor jumps keep their top margin. Licence fields say all three are required for Public, link that hint to every field, give a year format hint, and explain when no licences are available.

- The content seeder resolves asset dependencies at any depth.
