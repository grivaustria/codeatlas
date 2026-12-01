# Phase 6 — Version management: report

> **Status:** Done (pending owner review) · **Date:** 2026-12-01 · **Owner:** repo owner · Branch `feature/phase-6-versions` (local, not pushed)

## Implemented functionality

- **Create version from the editor (FR-VER-01, D-38):**
  - The asset editor's toolbar has **Create version…**, also on **Ctrl+Shift+S**.
  - It first saves unsaved drafts, then asks for the bump (with the next number shown) and a description.
  - The new version contains the saved files, plus the documentation, examples, dependencies and properties of the version the drafts came from.
  - The editor's base moves to the new version, and a status line confirms it.
  - If a newer version exists, it is refused with "Reset first". A stale save or an unchanged set is refused too. Scratch projects have no Create version.
- **Descriptions are required (D-40):**
  - Every version the owner creates needs a description of 1–1000 characters: from Edit content, the editor or restore.
  - The shared dialog validates this with React Hook Form and Zod, and the server checks it again.
  - Registration, promote and the seeder keep their fixed texts.
- **History and version detail:**
  - The History tab shows current and "restored from" badges. Each row offers **View** and **Compare** (with the current version); owners also get **Restore**.
  - A **Compare versions** button opens the compare page.
  - `/assets/$slug/versions/$version` shows one version read-only, in tabs: Files, Documentation, Examples, Dependencies, Configuration.
- **Restore (FR-VER-03, D-41):**
  - Restore copies an old version's full snapshot (files, docs, examples, dependencies, properties) into a new current version, after asking for a bump and a description.
  - The new version records which version it was restored from. No version is changed or removed.
  - Restoring a version identical to the current one is refused.
- **Compare (FR-VER-03, D-42):**
  - `/assets/$slug/compare?from=&to=` lists the entries that changed: files, documentation sections (`docs/<section>.md`) and properties (`properties.json`).
  - Each entry shows added, removed or modified. Unchanged entries appear on request.
  - The picked entry shows in Monaco's diff editor, side by side or inline. The diff is read-only and lazy-loaded, and it uses no new library.
  - The version pair lives in the URL. Visitors can compare Public assets.
- **Edit content (D-39):** the Files part is gone; code changes go through the editor, which the page links to. A save keeps the files of the loaded version unchanged.

## Files

| Area | Main files |
|---|---|
| Domain and persistence | `AssetVersion.RestoredFromVersionId` (self-reference), migration `AddRestoredFromVersion` |
| Use cases | `VersionService`: `RestoreAsync`, `CompareAsync`, `RequiredDescription`, and `AddNextVersionAsync`/`SaveNewVersionAsync`, which saves, restore and workspace versions share. `Versions/VersionDiff.cs`. `WorkspaceService.CreateVersionAsync` |
| API | `VersionsController` (`compare`, `{version}/restore`), `WorkspacesController` (`{uid}/versions`) |
| Frontend API | `src/api/versions` (restore, compare, `restoredFrom`), `src/api/workspaces` (`useCreateWorkspaceVersion`) |
| Shared | `components/shared/save-version-dialog.tsx` (RHF + Zod, the caller passes the save action), `components/version-diff/` (`DiffViewProps`, lazy `MonacoDiff`) |
| Editor | toolbar Create version, Ctrl+Shift+S (editor and Monaco), `save()` reports success |
| Pages | `assets/detail/_components/{history-tab,restore-version}.tsx`, `assets/version/`, `assets/compare/`; `assets/content` without `files-section.tsx` |
| Tests | `VersionManagementTests.cs`, `WorkspaceVersionTests.cs`, existing version tests given descriptions. Frontend: `asset-versions.test.tsx`, `asset-compare.test.tsx`, `editor-create-version.test.tsx`, plus updated content tests and the dialog test |

## Architectural decisions

D-38…D-42 are in `docs/ai/registers.md`. Owner choices (2026-12-01):
- files are edited in the editor only
- a description is required for every new version

## Database changes

There is one additive migration, `AddRestoredFromVersion`. I reviewed it: it contains `AddColumn` (nullable), `CreateIndex` and `AddForeignKey`, with the drops only in `Down`. The drift check reports no pending changes for either context. ERD v2.4 (Set 6).

**Local SQLite databases:** the `http-sqlite` profile never upgrades an existing file. Delete `backend/src/CodeAtlas.Api/App_Data/dev-app.db` and `dev-logs.db` before running Phase 6, or reads fail with "no such column: RestoredFromVersionId".

## API changes

See `docs/architecture/api.md` § Phase 6:
- `POST /assets/{uid}/versions/{version}/restore`
- `GET /assets/{uid}/versions/compare?from=&to=`
- `POST /workspaces/{uid}/versions`
- descriptions required on version saves
- `restoredFrom` on version items and details

## Tests performed (2026-12-01, this machine)

The owner's API was running in Visual Studio, which locks the backend build output. Backend gates therefore ran in a mirror copy of `backend/` and `seed/` in the scratchpad: same sources, separate `bin`/`obj`.

| Check | Result |
|---|---|
| `dotnet build` / `dotnet test` (SQLite, mirror) | 171 passed (9 new: 6 version management, 3 workspace version; existing tests now send descriptions) |
| `ef migrations has-pending-model-changes` (App, Logs) | no changes |
| `ci:check`, `npm test`, `npm run build` | pass. Monaco's diff is a lazy chunk (`monaco-diff`, 0.6 kB plus the shared Monaco chunk); the compare page is its own chunk; the entry chunk is 440 kB (432 kB in Phase 5) |
| `check:compliance`, `check:leaks` | clean |
| HTTP smoke on SQLite (mirror API on port 5055, fresh database) | 9/9, listed below |

The smoke run checked:

- a version without a description gives 400
- a workspace version keeps the docs
- a visitor compares a Public asset (modified, added and unchanged entries)
- restore creates 1.1.1 from 1.0.1
- an identical restore gives 400
- an anonymous restore gives 401
- the history shows "restored from"
- a workspace version after a restore gives 409 (Reset first)

**Exit criterion "diff and restore tested end to end":**

- **Through HTTP:**
  - `VersionManagementTests` covers compare statuses, visitors, restore content and history, the identical restore, the audit row, and descriptions.
  - `WorkspaceVersionTests` covers the editor path.
  - The smoke run repeats both against a running API.
- **Through the UI:** the page tests run the real pages with only `@/api/client` mocked.
  - `asset-compare.test.tsx` covers the default pair, the entry list, a picked entry, unchanged entries, inline mode and the URL.
  - `asset-versions.test.tsx` covers history actions, the restore dialog and request, and the version page.

A browser E2E test comes with Playwright in Phase 8.

## Known limitations

- **Not verified here:** Monaco's diff editor in a real browser, and Postgres, which CI checks after the push.
- Compare covers files, documentation and properties. Examples and dependencies are not diffed; both versions' pages show them.
- Restore copies dependencies on other assets only while those assets are active. Otherwise it is refused with the usual dependency message.
- After a restore, an open editor workspace is behind the current version and shows the "newer version" banner. Reset brings it up to date.

## Remaining work

Next is Phase 7 (Advanced), per `roadmap.md`. To reach `development`: push and open the PR when the owner says so, confirm CI (including Postgres), delete the local SQLite files, and click through a compare in a browser.
