# CodeAtlas

**Your engineering knowledge, organized and reusable.** A personal library of reusable components, helpers, hooks, snippets and their documentation, with a browser editor and a live preview, all on one asset model. One owner edits; anyone can read the assets marked **Public**.

**Front end**

![React](https://img.shields.io/badge/React-19.2-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06b6d4?logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-Radix-000000?logo=shadcnui&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-5-ff4154?logo=reactquery&logoColor=white)
![TanStack Router](https://img.shields.io/badge/TanStack_Router-1-000000?logo=tanstack&logoColor=white)
![React Hook Form](https://img.shields.io/badge/React_Hook_Form-7-ec5990?logo=reacthookform&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-4-3e67b1?logo=zod&logoColor=white)
![Sandpack](https://img.shields.io/badge/Sandpack-2-151515?logo=codesandbox&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-5fa04e?logo=nodedotjs&logoColor=white)

**Back end**

![.NET](https://img.shields.io/badge/.NET-10-512bd4?logo=dotnet&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169e1?logo=postgresql&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-tests_%26_local-003b57?logo=sqlite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-runs_%26_images-2496ed?logo=docker&logoColor=white)
![Swagger](https://img.shields.io/badge/OpenAPI-Swagger-85ea2d?logo=swagger&logoColor=black)

**Testing and quality**

![Vitest](https://img.shields.io/badge/Vitest-3.2-6e9f18?logo=vitest&logoColor=white)
![Testing Library](https://img.shields.io/badge/Testing_Library-16-e33332?logo=testinglibrary&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-9-4b32c3?logo=eslint&logoColor=white)
![Prettier](https://img.shields.io/badge/Prettier-3-1a2b34?logo=prettier&logoColor=white)

**Hosting and CI**

![Vercel](https://img.shields.io/badge/Vercel-web_app_and_API-000000?logo=vercel&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-Postgres-00e599?logo=neon&logoColor=black)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI%2FCD-2088ff?logo=githubactions&logoColor=white)

Without an icon: Zustand, EF Core 10, Serilog, xUnit v3, Playwright, axe-core, Monaco Editor (see [Stack](#stack)).

## Contents

- [Features](#features)
- [Stack](#stack)
- [Run it locally](#run-it-locally)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Test](#test)
- [CI](#ci)
- [Deploying](#deploying)
- [Releases](#releases)
- [Project layout](#project-layout)
- [Licence](#licence)

## Features

### Library

- **Asset types:** Components, Utilities (helpers), Custom Hooks and Snippets, each with its own library page (`/library/<section>`). Asset types and technologies are reference data, managed in **Settings**.
- **Register an asset** from the dashboard or a library page: name, summary, type, technology, category, visibility and licence. **Edit details** changes these later; the slug is generated from the name.
- **Public or Private:** Private assets are visible only to the owner, everywhere: lists, search, counts, categories, tags and downloads. Visitors read Public assets only.
- **Immutable versions:** registering creates 1.0.0. Every content change creates a new version with an owner-chosen semver bump (patch, minor or major) and an optional description of what changed; an existing version never changes.
- **What a version holds:**
  - files;
  - documentation in 11 sections: Overview, Purpose, Installation, Dependencies, Configuration, Usage, API (parameters, return type, types), Examples, Edge cases, Limitations, Changelog (Markdown with a live preview, sanitised when shown);
  - examples with input and output JSON;
  - dependencies (npm, NuGet or another asset; resolved at any depth);
  - property schemas (see [Configuration playground](#configuration-playground)).
- **Asset detail tabs:** Overview (with the licence panel), Source, Documentation, Examples, Dependencies, Tests, History, Preview and Configuration.
- **Edit content:** documentation, examples, dependencies and properties, saved as a new version. Code changes go through the editor.
- **Tags:** create, rename, archive and restore, assign to assets, filter lists and search by tag (Tags page).
- **Categories:** a category tree with asset counts. Visitors see a category only when it, or one of its sub-categories, holds a Public asset, and its count includes Public assets only.
- **Favorites and view counts:** the dashboard shows Favorites and Frequently accessed, plus quick actions (register, scratch project, import).
- **Search:** **Ctrl+K** (⌘K on a Mac) from anywhere opens search across asset names, summaries, tags, documentation and pages (`GET /api/search`).
- **Documentation page:** every documented asset you can see, searchable, with the selected asset's documentation beside the list.
- **Seed library:** 68 Private assets (personal-project code and generic patterns), loaded by an idempotent content seeder from `seed/` (`Seed:ContentPath`).
- **Account:** user name, email and last sign-in.

### Editor

- **Per-asset workspaces:** **Open in editor** opens the asset's files as server-side drafts. Drafts never change a version until you create one.
- **Monaco editor:** one model per file, cross-file TypeScript with React types, IntelliSense and diagnostics. Screen readers announce it as "Code of <file>".
- **File explorer:** create, rename and delete files and folders.
- **Tabs** with unsaved marks, and **resizable panels**.
- **Toolbar:** Save, Format, Undo/Redo, Find, Download (the project as a ZIP), Reset (back to the version) and editor settings.
- **Shortcuts:** Ctrl+S save, Ctrl+Shift+F format, Ctrl+P quick open, Ctrl+Enter run, Ctrl+Shift+S create version.
- **Restore on return:** open tabs, active file, layout and settings come back from the server.

### Live preview

- **Runtimes:** React/TypeScript, TypeScript console and HTML/CSS/JS previews in Sandpack's frame on CodeSandbox's separate origin, never inside the app. Preview code can't read the app's document, sessionStorage or localStorage (an E2E test proves it).
- **Refresh** on every edit or with **Run (Ctrl+Enter)**. The React preview shows `preview.tsx`'s default export.
- **Problems and Console tabs** with a preview status.
- **Preview tab** on the asset detail page.
- **npm allow-list:** the packages a preview may load, per template, editable in **Settings → Preview packages**.
- **Production CSP:** the build adds a Content Security Policy that allows only the app, the API and the preview origins.

### Configuration playground

- **Property schemas** saved with each version, edited in **Edit content → Properties**. Eight kinds: Text, Number, Yes/no, Select, Multi-select, Colour, Object (JSON) and Array (JSON).
- **Live controls** beside the preview (the asset's Preview tab and the editor's Props panel) re-render it as you change them.
- **Responsive viewports:** Full, Desktop (1280 px), Laptop (1024 px), Tablet (768 px) and Mobile (375 px).
- **Export:** Download JSON and Copy JSX.
- **Configuration tab** on the asset detail page.

### Scratch Workspace

- Private multi-file projects that are not assets, in the same editor. Create one from a template (React TypeScript, vanilla TypeScript or static HTML), rename it, archive and restore it. There is no Reset, since there is no version to go back to.
- **Promote to asset** registers version 1.0.0 from the saved files and turns the project into that asset's workspace.

### Versions

- **Create version… (Ctrl+Shift+S)** saves the drafts first, then creates the next version from them, with the bump and an optional description.
- **Version detail pages** for every version, and **History** lists them all.
- **Restore** brings an old version back as a new one, marked "restored from" in the history. Nothing is overwritten.
- **Compare** any two versions (files, documentation and properties) side by side or inline.

### Import and export

- **Import** (`/import`): drop a project ZIP, a CodeAtlas export, a `codeatlas.json` or loose source files.
  - The server checks the upload first and refuses hostile archives (path traversal, zip bombs, oversized bodies). Unusable files are skipped with a warning.
  - **Preview import** shows what would be created. Adjust or skip each candidate, including its licence.
  - **Import** registers the chosen assets at 1.0.0 in one step: all or none.
  - `LICENSE`, `LICENCE`, `COPYING` and `NOTICE` files are kept.
- **Export:**
  - **Download ZIP:** a whole version, in the import format.
  - **Docs ZIP:** the documentation only.
  - **Download** in the editor: the workspace's project as a ZIP.
  - **Export this page:** the assets on a library list, in one ZIP.
  - Visitors can download Public assets. Exports re-import losslessly.

### Server runs (optional)

- **Run (Ctrl+Enter)** sends C#, Python and SQL projects to a separate **execution worker**. It runs the saved files in a throw-away Docker container:
  - no network, a read-only root, an unprivileged user and every capability dropped;
  - files go in as a tar, never as a bind mount;
  - limits: C# 120 s, 1 GB memory, 2 CPUs, 512 processes; Python and SQL 15 s, 256 MB, 1 CPU, 64 processes;
  - output is capped per stream.
- **SQL** runs statement by statement on a fresh in-memory SQLite database.
- **The Run tab** shows status, output and errors, with **Cancel**.
- **Switch:** `Execution:Enabled`. It is off by default and in production, where no worker is deployed. When it is off, nothing is queued and the Run tab explains why. Browser previews are unaffected.

### npm package

- React and TypeScript components, hooks and helpers download as a private, installable **source package**: `npm install ./codeatlas-<slug>-<version>.tgz`.
- React is a peer dependency, the README is generated from the documentation, and `package.json` carries `license` (an SPDX id or `UNLICENSED`).

### Licensing and legal

- **Licences** (read-only reference data, `GET /api/licenses`): All rights reserved, MIT, Apache-2.0 and GPL-3.0-or-later.
- **The Public gate:** a Public asset needs a licence, a copyright holder and a year, enforced by the server.
  - The holder may not contain line breaks, control characters or bidirectional-text characters.
  - The year may be any year some time zone has reached.
  - Nothing is assigned automatically: an unlicensed asset shows "all rights reserved".
- **Licence fields** appear in Register, Edit details, Promote and Import.
- **`LICENSE` in every download:** every ZIP export and npm package carries one.
  - MIT has the copyright line filled in.
  - Apache-2.0 and GPL-3.0-or-later have a notice header and the verbatim SPDX text, embedded and checksum-guarded.
  - Otherwise the file is an "all rights reserved, no licence granted" notice.
  - A stored root `LICENSE`, `README.md` or `package.json` is kept as `LICENSE.upstream`, `README.upstream.md` or `package.upstream.json`.
- **Legal section:** a site footer with the copyright notice and Legal links, and `/legal` with five documents: Terms of Use, Privacy Notice, Code Usage Disclaimer, Copyright and Licensing Policy, and Acceptable Use Policy. Each has dates, a version and contents. They are drafts awaiting legal review, not yet in effect.
- **Third-party notices:** `npm run notices` writes `public/third-party-notices.txt` (served at `/third-party-notices.txt`, linked from the footer). It holds the licence and notice texts of every package in the bundle, including shadcn/ui and the upstream texts in `scripts/notices/`.
- **Retention (30 days):** a daily job in the API clears the IP address and device name on audited rows last changed more than 30 days ago. It also deletes older audit-log rows and refresh tokens that expired more than 30 days ago (`Retention:*`).

### Security

- **Sessions:**
  - The access token lasts 5 minutes and lives in memory only. The app refreshes it without the user noticing.
  - The refresh token lasts 7 days and lives in sessionStorage. It rotates atomically on every use.
  - A reused refresh token counts as a replay and ends that whole session family.
- **Rate limits:**

| What | Limit | Setting |
|---|---|---|
| Sign-in | 10 a minute per IP (IPv6 grouped by /64) | `RateLimiting:AuthPermitsPerMinute` |
| Sign-in, all addresses together | 30 a minute | `RateLimiting:AuthGlobalPermitsPerMinute` |
| Refresh, sign-out, current user | 60 a minute per IP | `RateLimiting:SessionPermitsPerMinute` |
| Visitors' heavy reads (search, compare, ZIP export, npm package) | 60 a minute per IP; the signed-in owner is exempt | `RateLimiting:PublicPermitsPerMinute` |

- **Client address behind a proxy:** `ForwardedHeaders:ForwardLimit` (default 1) sets how many proxy hops are trusted, so rate limits and audit IPs use the address the platform's proxy saw, not one the client wrote.
- **Safe defaults:**
  - Swagger and server runs are off unless configured; Development turns both on.
  - Production errors never include stack traces.
  - Malformed JSON is reported as "Invalid value." with its path, not the parser's message.
- **Web app headers** (`vercel.json`):
  - no framing (`frame-ancestors 'none'`, `X-Frame-Options: DENY`);
  - HSTS, `nosniff`, a referrer policy and a permissions policy;
  - a year-long cache only for hashed build files.
- **Stored code is data:** it runs only in the preview's separate origin or in the worker's containers, never in the API process. Markdown is sanitised.
- **Dependencies:** `npm audit --omit=dev` reports 0 vulnerabilities (DOMPurify pinned to 3.5.1 through an override). Every dependency licence is checked by `npm run check:licenses`.

### Accessibility

- **Standard:** WCAG 2.1 AA, checked by axe on every route, in both themes, signed in and as a visitor. Monaco and the preview frame are excluded as third-party.
- **Skip to content** is the first Tab stop.
- **Dialogs** trap focus, close with Esc and return focus to the control that opened them.
- **Contrast and names:** visible focus rings, contrast-checked status colours, and spoken names that include the visible text.
- **Phone widths:** the sidebar becomes a 56 px icon rail and nothing scrolls sideways at 375 px.
- **Keyboard:**

| Keys | Does |
|---|---|
| Tab (first) | Skip to content |
| Ctrl+K / ⌘K | Search |
| Ctrl+P | Quick open (editor) |
| Ctrl+S | Save drafts |
| Ctrl+Enter | Run |
| Ctrl+Shift+F | Format |
| Ctrl+Shift+S | Create version |
| Esc | Close a dialog |

### Performance

- **NFR-PERF-01:** list and dashboard responses under 300 ms at the 95th percentile with 5,000 assets, measured in CI on Postgres 17 (200 requests per case).

| Case | p95 |
|---|---|
| Tag list (visitor), the slowest | 39.8 ms |
| Dashboard, signed in | 37.4 ms |
| Dashboard (visitor) | 28.4 ms |
| Asset lists and searches | 9.6–21.5 ms |
| Ctrl+K search (visitor) | 20.6 ms |
| Categories (visitor) | 7.7 ms |

- **NFR-PERF-02:** the code editor and the preview bundler load lazily, outside the first page load. `npm run check:lazy` verifies it after every build.

### Branding

- The type-case logo appears in the sidebar, on the sign-in page and as the favicon (light and dark).
- Logo files are in `public/brand/`: square, horizontal and white versions. The wordmark is outlined, so the app loads no extra font.

## Stack

| Part | Technology |
|---|---|
| Web app | React 19, TypeScript 5.9, Vite 7, Tailwind 4, shadcn/ui (Radix), lucide-react, TanStack Query 5 and Router 1, React Hook Form 7 + Zod 4, Zustand (access token only), Monaco Editor, Sandpack, react-markdown + rehype-sanitize |
| API | ASP.NET Core (.NET 10), EF Core 10, PostgreSQL 17 (SQLite for tests and Docker-less local runs), Serilog, Swagger (Development only) |
| Worker | .NET 10 worker service + the docker CLI |
| Tests | Vitest + Testing Library, xUnit v3, Playwright + axe-core |
| Hosting | Vercel (web app; API container on the Container runtime), Neon (Postgres) |

Node 22 (`.nvmrc`) and the .NET SDK in `backend/global.json`.

## Run it locally

```sh
npm ci
dotnet restore backend/CodeAtlas.slnx

# With Docker: Postgres from docker-compose.yml
docker compose up -d db
dotnet run --project backend/src/CodeAtlas.Api

# Without Docker: SQLite files under backend/src/CodeAtlas.Api/App_Data/
dotnet run --project backend/src/CodeAtlas.Api --launch-profile http-sqlite

npm run dev            # http://localhost:5173, /api proxied to http://localhost:5000
```

In Development the API:
- migrates and seeds on start;
- creates a signing key per run;
- turns on Swagger and server runs;
- allows `http://localhost:5173`;
- prints a one-time owner password, unless `Owner:Password` is set in user-secrets.

Server runs also need the worker and Docker: `dotnet run --project backend/src/CodeAtlas.Worker` with the same database settings.

`dotnet run --project backend/src/CodeAtlas.Api --no-launch-profile -- migrate` applies the migrations, seeds reference data and the owner, then exits. The deploy runs this. Keep `--no-launch-profile` when migrating a real database: without it, `dotnet run` applies `launchSettings.json`, which switches to Development and its localhost connection string.

## Configuration

API settings come from `appsettings.json`, environment variables (`Section__Key`) or user-secrets. Defaults are production-safe.

| Setting | Default | Purpose |
|---|---|---|
| `ConnectionStrings:App`, `ConnectionStrings:Logs` | empty | Database connections. When `App` is empty, `DATABASE_URL` (a `postgres://` URL, as Neon and Vercel's Neon integration give) is used |
| `Database:Provider` | `Postgres` | `Postgres` or `Sqlite` |
| `Database:MigrateOnStartup`, `Database:SeedOnStartup` | `false` | Migrate and seed when the API starts (on in Development) |
| `Jwt:SigningKey` | — | Required outside Development: 64+ random characters |
| `Jwt:Issuer`, `Jwt:Audience` | `codeatlas-api`, `codeatlas-web` | Token issuer and audience |
| `Jwt:AccessTokenMinutes`, `Jwt:RefreshTokenDays` | `5`, `7` | Token lifetimes |
| `Owner:UserName`, `Owner:Email`, `Owner:Password` | — | The owner account created by seeding or `migrate` (password needed only the first time) |
| `Storage:LocalRoot` | `App_Data/files` | Local file storage root |
| `Cors:AllowedOrigins` | `[]` | Web app origins allowed to call the API |
| `ForwardedHeaders:TrustAllProxies` | `false` | Trust `X-Forwarded-*` from any proxy (needed on Vercel) |
| `ForwardedHeaders:ForwardLimit` | `1` | Proxy hops to trust |
| `ForwardedHeaders:KnownProxies` | `[]` | Specific proxy addresses to trust instead |
| `RateLimiting:*` | see [Security](#security) | Request limits |
| `Swagger:Enabled` | `false` | Swagger UI and JSON (always on in Development) |
| `Execution:Enabled` | `false` | Accept server runs (on in Development) |
| `Execution:Docker:Executable`, `Execution:Docker:CancelPollMs` | `docker`, `1000` | Worker: docker CLI and cancel polling |
| `Execution:Worker:PollIntervalMs`, `PullImagesOnStart`, `StaleGraceSeconds` | `1000`, `true`, `120` | Worker: job polling, image pulls, stale-job recovery |
| `Retention:Enabled`, `Days`, `IntervalHours`, `StartupDelayMinutes` | `true`, `30`, `24`, `5` | The retention job |
| `Seed:ContentPath` | — | Folder of seed assets (`seed/`) |
| `Serilog:*` | console, Information | Logging (never tokens, bodies or personal data) |

Web app: `VITE_API_BASE_URL` is the API origin in a production build (empty in development, where Vite proxies `/api`). The build adds it to the CSP's `connect-src`. It is never a secret.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Vite dev server (writes the third-party notices first) |
| `npm run build` | Production build into `dist/` (notices first) |
| `npm run preview` | Serve the production build |
| `npm test`, `npm run test:watch` | Vitest unit and component tests |
| `npm run e2e`, `npm run e2e:report` | Playwright suites, and their HTML report |
| `npm run type-check`, `npm run lint`, `npm run format`, `npm run format:check` | TypeScript, ESLint and Prettier (`src/` and `e2e/`) |
| `npm run ci:check` | type-check + lint + format check (the precommit gate) |
| `npm run check:all` | Every quality gate against `scripts/gates-baseline.json` |
| `npm run check:compliance` | Project rules on the uncommitted diff |
| `npm run check:leaks` | Private denylist scan |
| `npm run check:licenses` | Dependency licences against the allowed list |
| `npm run check:lazy` | Monaco and Sandpack stay out of the entry chunk (after a build) |
| `npm run notices` | Write `public/third-party-notices.txt` |
| `npm run baseline:measure` | Re-measure the gates baseline |
| `npm run doc:claims` | List claims in docs to verify |

## Test

| What | Command |
|---|---|
| Format, types, lint | `npm run format`, then `npm run ci:check` |
| Unit and component tests | `npm test` (`src/test/`) |
| Backend tests | `dotnet test --solution backend/CodeAtlas.slnx`: `CodeAtlas.UnitTests` and `CodeAtlas.IntegrationTests` (SQLite; set `TEST_POSTGRES` for Postgres) |
| End-to-end | `npm run e2e` with `E2E_OWNER_USERNAME` and `E2E_OWNER_PASSWORD` set to throwaway values (12+ characters); Playwright starts the API (port 5100, SQLite, server runs off) and the production build (port 4173) itself |
| Smoke test of a live deployment | `npx playwright test --config e2e/smoke.config.ts` with `SMOKE_APP_URL`, `SMOKE_API_URL` and optionally `SMOKE_VERSION`; read-only |
| Quality gates | `npm run check:all`, `npm run check:licenses`, `npm run check:lazy` (after a build) |
| Performance (NFR-PERF-01) | `CODEATLAS_PERF_TESTS=1 TEST_POSTGRES=… dotnet test --project backend/tests/CodeAtlas.IntegrationTests --filter-class "*PerformanceTests"` |

**E2E suites** (`e2e/tests/`) run against the real API, with no mocking and a screenshot per step in `e2e/screenshots/`:

| Suite | Covers |
|---|---|
| `auth` | Sign-in form, empty fields, unknown user, success, sign-out |
| `assets` | Register, edit, Public/Private; the visitor sees only Public |
| `workspace` | Edit two files, save, reload restores them, create a version, compare, restore |
| `import-export` | Import a ZIP (preview, then confirm), export it again |
| `preview-isolation` | Preview code can't read the app's document or storage |
| `runs-disabled` | With server runs off, Run explains why |
| `accessibility` | axe on every route, both themes, owner and visitor |
| `keyboard` | Skip link, Ctrl+K, dialog focus trap and return |

**Smoke suite** (`e2e/smoke/`):
- the API is healthy and reports the deployed version;
- no Swagger, and server runs are off;
- the web app sends its security headers and CSP;
- deep links work;
- a Public asset opens;
- sign-in refuses an unknown user.

## CI

| Workflow | Jobs |
|---|---|
| `.github/workflows/frontend.yml` | `build` (ci:check, unit tests, build, check:lazy), `gates` (compliance on the diff, then check:all), `e2e` (Playwright on Postgres 17, after the production `migrate` on an empty database), `leaks` (denylist from the `LEAK_TERMS` secret) |
| `.github/workflows/backend.yml` | `test` (SQLite), `postgres` (Postgres 17), `docker` (API and worker images), `worker-containers` (real sandboxed runs), `performance` (NFR-PERF-01, numbers in the job summary) |
| `.github/workflows/deploy.yml` | `gates`, then `deploy` (production environment): see [Deploying](#deploying) |

## Deploying

Production is two **Vercel** projects from this repository, a static web app and the API container, with Postgres on **Neon**. The execution worker is not deployed, so server runs are off (`Execution__Enabled=false`).

A release deploys in two parts:

1. **Web app and API:** pushing the release branch `release/vX.Y.Z` makes Vercel build and deploy both projects through its Git integration.
   - The web app project builds from the repo root: `npm run build` with its environment variable `VITE_API_BASE_URL` (`vercel.json`).
   - The API project has Root Directory `backend`: Vercel's Container runtime builds `backend/Dockerfile` (`backend/vercel.json`).
   - Both files enable Git deployments for `release/v*` only, so `development`, `main` and work branches never deploy.
2. **Database and checks:** pushing the tag `vX.Y.Z` (cut with `/release`) runs `.github/workflows/deploy.yml`:
   1. gates;
   2. `migrate` against Neon's direct connection;
   3. a check that the API image builds;
   4. a wait until the live `/api/health` reports the new version;
   5. a check that the web app builds;
   6. a read-only smoke test of the live URLs (`e2e/smoke`).

Vercel deploys the API when the release branch is pushed, before the tag runs the migrations. Migrations are additive, so the API keeps working on the old schema, but a feature that needs a new table or column fails until the migration step finishes. Publish the tag straight after pushing the release branch.

A manual run of the workflow is a dry run by default: it builds everything and changes nothing.

**One-time setup (owner):**

| Where | What |
|---|---|
| Vercel: web app project | Connected to this repository, Root Directory the repo root. Set **Production Branch** to the current release branch (`release/v1.0.4`) and change it at each release. Environment: `VITE_API_BASE_URL` = the API project's URL |
| Vercel: API project | Connected to this repository, Root Directory `backend`, Framework Preset **Other** with no build, output or install overrides. Same **Production Branch** as the web app. In its **Storage** tab, create a Neon Postgres 17 database and connect it: that adds `DATABASE_URL` (pooled, used by the API). Environment: `PORT=8080`, `Jwt__SigningKey` (64+ random characters), `Cors__AllowedOrigins__0` (the web app's URL), `ForwardedHeaders__TrustAllProxies=true`, `ForwardedHeaders__ForwardLimit=1`, `Swagger__Enabled=false`, `Execution__Enabled=false` |
| Neon | The **direct** connection string, for migrations: in the API project's **Storage** tab, open the database in Neon → **Connect**, turn **Connection pooling** off and copy the `postgresql://…` string |
| GitHub environment `production` | Secrets: `NEON_DIRECT_URL` (the direct string above), and `OWNER_PASSWORD` for the first deploy only (delete it afterwards). Variables: `API_URL`, `APP_URL`, `OWNER_USERNAME`, `OWNER_EMAIL` |
| Every provider | Log retention of 30 days or less |

After the first deploy, check the client address behind Vercel's proxy: send a request with `X-Forwarded-For: 192.0.2.1` and confirm the API logs your own address, not that one.

**Rollback:**
- **API and web app:** promote the previous deployment of that project on Vercel. Migrations are additive, so an older API still runs.
- **Data:** Neon's point-in-time restore.

## Releases

- **Changelog:** `CHANGELOG.md` (Keep a Changelog, semver). Every merged change adds a line under `[Unreleased]`.
- **Cutting a release:** `/release` (skill `release-versioning`).
  1. It moves `[Unreleased]` into a version section and bumps the version in `package.json` and `backend/Directory.Build.props` (the API reports it at `/api/health`).
  2. It creates the frozen branch `release/vX.Y.Z` at the release commit. Nobody commits to it, rebases it or moves it.
  3. It publishes the tag `vX.Y.Z` with a GitHub Release carrying that changelog section.
- **Where it goes:** the branch deploys the web app and the API on Vercel, and the tag migrates the database and checks the live version.
- **Old versions:** check out `release/vX.Y.Z` to see or run one.

## Project layout

| Path | Holds |
|---|---|
| `src/` | The web app: `api/<module>/` (one module per API area: `.api`, `.keys`, `.queries`, `.mutations`, `.types`), `pages/`, `components/`, `layouts/`, `hooks/`, `routes/router.tsx` |
| `src/test/` | Unit and component tests |
| `backend/src/CodeAtlas.Domain` | Entities |
| `backend/src/CodeAtlas.Application` | Features (services, DTOs, rules) |
| `backend/src/CodeAtlas.Infrastructure` | EF Core, migrations, storage, execution (Docker runner), retention, seeding |
| `backend/src/CodeAtlas.Api` | Controllers, auth, rate limits, startup |
| `backend/src/CodeAtlas.Worker` | The execution worker |
| `backend/tests/` | `CodeAtlas.UnitTests` and `CodeAtlas.IntegrationTests` (xUnit v3) |
| `e2e/` | Playwright: `tests/` (journeys, accessibility, keyboard), `helpers/`, `screenshots/`, `smoke/` with `smoke.config.ts` |
| `seed/` | The seed library |
| `public/` | Static files: `brand/` logos, `third-party-notices.txt` |
| `scripts/` | Quality gates, compliance, licence, leak and lazy-chunk checks; `notices/` upstream licence texts |
| `.github/workflows/` | `frontend.yml`, `backend.yml`, `deploy.yml` |
| `vercel.json` | Web app hosting: rewrites, headers, Git deploy branches |

## Licence

All rights reserved: no licence is granted for this repository. Assets published in the app carry the licence their owner chose for each of them. Third-party notices: `public/third-party-notices.txt`.
