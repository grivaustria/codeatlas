# Phase 7 — Advanced: report

> **Status:** Done (pending owner review of PR c) · **Date:** 2026-12-02 · **Owner:** repo owner · Three PRs:
> - (a) import/export: #7, merged
> - (b) execution worker: #8, merged
> - (c) npm package: `feature/phase-7c-npm-package`

Exit criterion: **malicious ZIP and runaway job tests pass; a C# snippet runs isolated.** All of it is met: the ZIP tests run locally and in CI, and the container tests ran in CI (11/11, none skipped).

## Implemented functionality

- **Import (FR-IO-01, D-43…D-45, PR a):** `/import` takes a project ZIP, a CodeAtlas export (one or many assets), a `codeatlas.json` or loose source files.
  - **Preview first:** the server reads the upload in memory and shows what it would create, writing nothing. One card per candidate lets you include or exclude it and set name, summary, type, technology, category and visibility, and shows its files, warnings and errors.
  - **Confirm:** the same upload is sent again, the server validates it again and matches each choice by fingerprint, then registers every chosen asset at 1.0.0 in one transaction: all or none.
  - **Hostile archives** are rejected outright: traversal, absolute or drive paths, backslashes, symlinks, nested archives, too many entries, too much data once unzipped, or a zip-bomb compression ratio (both declared and measured).
  - **Unusable entries** (binary, unknown type, generated folders, files over 256 KB) are skipped with a warning.
  - Uploads are limited to 10 MB, and an oversized upload gets a 413 before anything is read.
- **Export (FR-IO-02, D-46, PR a):**
  - Download ZIP and Docs ZIP for any version, which visitors can use on Public assets.
  - Download the project as a ZIP from the editor, which saves first.
  - Export this page on library lists, for several assets at once.
  - The export format is the import format, and an export followed by an import gives the same snapshot.
  - Downloads use `apiDownload`, an approved addition to the shared API client (D-51).
- **Server-side runs (FR-RUN-03/04, D-47…D-49, D-52, PR b):** Run (Ctrl+Enter) in the editor sends C#, Python and SQL projects to the execution worker instead of the browser preview.
  - **In the editor:** it saves first, queues the run, then polls it. The Run tab shows the status, output, errors, exit code and duration, with Cancel. It also says when no worker has picked the run up.
  - **The worker** is its own process and image. It claims one job at a time and runs it in a throw-away container: no network, read-only root, an unprivileged user, every capability dropped, and limits on time, memory, CPU, processes and open files. Output is capped at 1 MB per stream.
  - **Runtimes:** C# is built offline from a generated project. Python runs `main.py` or the single `.py` file. SQL runs on a fresh in-memory SQLite database and prints the result sets.
  - **Limits on users:** only the owner can run code, with at most 3 active runs.
- **npm package (FR-IO-03, D-50, PR c):** "npm package" on component, hook and helper assets on React or TypeScript downloads `codeatlas-<slug>-<version>.tgz`.
  - It contains `package.json` (`@codeatlas/<slug>`, the asset version, `"private": true`, the entry file, React as a peer, npm dependencies), the TypeScript source, and a README built from the docs.
  - The package is deterministic: the same version always gives the same bytes.
  - The design, including a compiled build in the worker for later, is in `docs/architecture/npm-packages.md`.

## Files

- **Backend:**
  - `Application/Features/ImportExport/`: `ArchiveReader`, `ImportReader`, `ImportService`, `ExportService`, `NpmPackageBuilder`, DTOs; `Common/Files/SourceFileRules`
  - `Application/Features/Execution/`: `RuntimeCatalog`, `ExecutionService`, `JobDispatcher`, `ISandboxRunner`, DTOs
  - `Domain/Execution/ExecutionJob.cs`; `Infrastructure/Execution/DockerRunner.cs`; `Persistence/Configurations/ExecutionConfigurations.cs`; migration `AddExecution`
  - `ExecuteInTransactionAsync` now joins an open transaction
  - Controllers: `ImportsController`, `ExportsController`, `RunsController`, plus export and npm actions on `VersionsController` and `WorkspacesController`; `Api/Infrastructure/UploadLimitAttribute`
  - `src/CodeAtlas.Worker/` (`Program.cs`, `ExecutionWorker.cs`, appsettings); `Dockerfile.worker`
- **Frontend:**
  - API modules: `src/api/import-export/`, `src/api/runs/`; `apiDownload` in `src/api/client.ts`
  - Pages: `src/pages/import/` (page, file drop, candidate card, schema)
  - Components: `components/shared/export-button.tsx`; `components/workspace-editor/run-output.tsx`, with the bottom panel, editor and screen wiring
  - Utils: `utils/server-runtime.ts`, `utils/npm-package.ts`, `downloadBlob`
- **CI:** the `worker-containers` job and the worker image build in `.github/workflows/backend.yml`.
- **Docs:**
  - `docs/architecture/npm-packages.md`; ERD v2.5
  - `api.md` Phase 7a/7b/7c; route catalog
  - `security.md` (uploads and execution rows built), `backend.md` §5, `foundation-aspnet.md` (running the worker)
  - CHANGELOG; registers D-43…D-52

## Architectural decisions

| ID | Decision |
|---|---|
| D-43 | Stateless import: preview, then the same upload again on confirm |
| D-44 | Import formats; all or none |
| D-45 | ZIP limits and rejections |
| D-46 | Export format = import format |
| D-47 | Execution queue: conditional claim, owner only, 3 active |
| D-48 | Container isolation flags; limits per runtime |
| D-49 | Runtimes on official images |
| D-50 | Source npm package |
| D-51 | `apiDownload` in `client.ts` |
| D-52 | The worker on a dedicated host (the Docker socket is root-equivalent) |

## Database changes

- Migration `AddExecution` (additive only): tables `ExecutionJob` and `ExecutionResult` with indexes (Status, QueuedAt) and (CreatedBy, Status). ERD v2.5.
- The job's files, stdout, stderr and tests JSON are redacted in the audit trail.

## API changes

- **Import and export:**
  - `POST /imports/preview`, `POST /imports`
  - `GET /assets/{uid}/versions/{v}/export[?part=docs]`, `GET /workspaces/{uid}/export`, `POST /exports/assets`
  - `GET /assets/{uid}/versions/{v}/npm-package`
- **Runs:** `POST /workspaces/{uid}/runs`, `POST /assets/{uid}/versions/{v}/runs`, `GET /runs/{uid}`, `POST /runs/{uid}/cancel`

Details are in `docs/architecture/api.md`.

## Tests performed

- **Backend locally (SQLite, in a copy of the backend while Visual Studio locked `bin`):**
  - build, then 250 tests with 0 failures; the 11 container tests are skipped on this machine (no Docker)
  - EF drift check for both contexts: none
- **Container tests in CI** (`worker-containers`, PR #8, commit 82c46ff): 11/11 passed, 0 skipped:
  - C# runs, including a project with a helper file, and a C# compile error is reported
  - Python with helper files; SQL result sets
  - timeout, network blocked, memory kill, fork bomb capped, output capped, read-only root, cancel
- **Postgres in CI:** PR #7 and PR #8 passed.
- **Frontend:** format, ci:check, all tests, build, compliance and the leak check pass.
- **HTTP smoke (fresh SQLite, PR a): 18/18:**
  - preview without writes, project ZIP, confirm, export, round-trip fingerprint
  - hostile ZIPs, the zip bomb, a 413, visitors
- **Worker without Docker (PR b):** against a real API, the worker claimed a queued run and failed it cleanly with "The worker cannot start containers".

## Known limitations

- **Browser checks:** import, downloads, the Run tab and npm downloads have not been clicked through in a browser. E2E testing comes in Phase 8.
- **Cross-origin downloads:** `Content-Disposition` is not exposed by CORS, so downloads would fall back to a file name built in the app.
- **No local runs:** server-side runs need a worker with Docker, which this machine doesn't have, so runs here are queued and then fail (or wait for a worker).
- **Deployment:** the worker is designed to run on its own host (D-52); deploying it belongs to Phase 8.
- **Uncompiled packages:** npm packages ship TypeScript source. The consumer's bundler has to compile it, and some setups need configuration (README).
- **Asset dependencies in import:** they travel by slug, and are dropped with a warning when the target library lacks them.

## Remaining work

- Push and merge PR (c) when the owner says so; CI then confirms Postgres for it.
- Phase 8 (production readiness) needs its own approved plan, and the owner's answer to Q-02 (where the API and database are hosted).
