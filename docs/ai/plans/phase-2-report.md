# Phase 2 — Asset management: report

> **Status:** Done (pending owner review) · **Date:** 2026-12-01 · **Owner:** repo owner · Branch `feature/phase-2-asset-management` (local, not pushed)

## Implemented functionality

- **Tags (FR-TAG-01, FR-LIB-02):** create, rename (re-slugs), archive and restore; assign up to 20 per asset; filter lists by one or more tags (all must match); search matches tag names. Visitors only see tags used by Public assets (D-16). Owner Tags page; tag picker with inline create in the asset form; tag filter and tag chips in library lists; Tags sidebar item enabled.
- **Versions (FR-VER-01/02, D-05, D-13):** registering an asset creates 1.0.0. Saving content creates a new immutable version from a full snapshot. The owner picks patch, minor or major (patch preselected) and may describe the change. A stale base version returns 409 and an unchanged snapshot returns 400. `Asset.CurrentVersionId` always points at the latest version.
- **Version content:** files (validated relative paths, language from the extension, size, SHA-256), the nine documentation sections plus `api` and `edgeCases` (D-14), examples with input/output JSON (validated and compacted, never evaluated), and dependencies (npm, NuGet, other assets).
- **Asset detail (FR-LIB-03):** tabs kept in the URL:
  - Overview
  - Source (read-only, highlighted, copy)
  - Documentation (sanitized Markdown, with owner edit links)
  - Examples
  - Dependencies
  - Tests (`*.test.*` / `*.spec.*` files, shown as text)
  - History

  Preview (Phase 4) and Configuration (Phase 5) stay disabled with their phase label.
- **Content editor:** files, documentation (Markdown with live sanitized preview), examples and dependencies (with an asset search). A save dialog shows the next version number, and an unsaved-changes guard warns before leaving.
- **Helper, hook and snippet specifics (FR-LIB-05/06/07):** `api` and `edgeCases` doc sections, input/output examples, test files, any language (prism-react-renderer grammars; unknown languages render as plain text).
- **Favorites and access counts (FR-LIB-08, FR-DASH-03):** owner favorites; view counts recorded by a direct update with no audit row and no `UpdatedAt` change (D-12). The dashboard adds Favorites (owner only) and Frequently accessed.
- **Search (FR-NAV-02):** `/search` across names, summaries, tags and the current version's docs, ranked in that order, honouring visibility. Ctrl+K uses it and shows where each hit matched.
- **Documentation page:** searchable list of documented assets with the selected asset's docs. Documentation sidebar item enabled.
- **Seed library (FR-LIB-09, D-11, D-17):** an idempotent content seeder (`Seed:ContentPath`) loads 68 Private assets:
  - 35 imported from personal projects and generalised
  - 33 generic patterns written from scratch

  The list and the items skipped (with reasons) are in `seed/README.md`.

## Files

| Area | Main files |
|---|---|
| Domain | `Domain/Assets/{AssetTag,AssetVersion,AssetFavorite}.cs`, `Classification/ClassificationEntities.cs` (`Tag`), `Assets/Asset.cs` |
| Use cases | `Application/Features/{Tags,Versions,Search,Seeding}/`, `Assets/AssetService.cs`, `Dashboard/DashboardService.cs`, `Common/Text/SemanticVersion.cs`, `Common/Files/{AssetPath,LanguageMap}.cs` |
| Persistence | `Configurations/{TagConfigurations,AssetVersionConfigurations,AssetFavoriteConfiguration}.cs`, `AppDbContext.cs` (jsonb on Postgres only, `ExecuteInTransactionAsync`), `Auditing/AuditInterceptor.cs` (redaction), `Seeding/SeedFolderReader.cs`, migrations `AddTags`, `AddAssetVersions`, `AddFavoritesAndViews` |
| API | `Controllers/{TagsController,VersionsController,SearchController}.cs`, `AssetsController.cs` (tags, favorite, view) |
| Frontend API | `src/api/{tags,versions,search}/`, `src/api/assets/` (tags, favorite, view), `src/api/dashboard/` |
| Frontend UI | `src/pages/{tags,documentation,assets/content}/`, `src/pages/assets/detail/` (+ `_components/`), `src/components/shared/{markdown-view,code-block,asset-docs,tag-picker,favorite-toggle,save-version-dialog,textarea-field}.tsx`, `src/utils/version-input.ts`, `src/constants/doc-sections.ts` |
| Seed | `seed/README.md`, `seed/assets/<slug>/` (68) |
| Tests | `backend/tests/CodeAtlas.IntegrationTests/{TagTests,VersionTests,EngagementTests,SeedTests}.cs` + `SeedFixture/`, `UnitTests/VersioningTests.cs`, `src/test/pages/{tags,assets,documentation,dashboard}/…`, `src/test/components/shared/markdown-view.test.tsx`, `src/test/fixtures.ts` |

## Architectural decisions

The following were added to `docs/ai/registers.md`:

- **D-12:** view counts are updated directly and not audited.
- **D-13:** a version is a full immutable snapshot. The owner picks the bump; `baseVersion` gives a 409 on conflict.
- **D-14:** helper/hook specifics live in the existing child tables, plus the `api` and `edgeCases` sections.
- **D-15:** react-markdown, rehype-sanitize and prism-react-renderer, with no `dangerouslySetInnerHTML`. This replaces DOMPurify.
- **D-16:** visitors get no private tags or dependencies.
- **D-17:** the seed library lives in `seed/` and is imported by a config-gated, idempotent seeder.
- **R-04:** a new risk, personal-project leftovers in seed content.

Roadmap gained per-phase **Scope details** from the owner's phase briefs. ERD `codeatlas.md` is now v2.0 (Set 2): `AssetExample.Code` became `SampleCode` before it was built, so the audit redaction does not hide `AssetType.Code`.

## Database changes

Three additive migrations (reviewed: only `CreateTable`, `AddColumn` and `CreateIndex`; the drift check shows no pending model changes for either context):

| Migration | Changes |
|---|---|
| `AddTags` | `Tag`, `AssetTag` |
| `AddAssetVersions` | `AssetVersion`, `AssetFile`, `AssetDocumentation`, `AssetExample` (`jsonb` I/O on Postgres), `AssetDependency`, `Asset.CurrentVersionId` |
| `AddFavoritesAndViews` | `AssetFavorite`, `Asset.ViewCount`, `Asset.LastViewedAt` |

Every table has its own surrogate key, `Uid` and the audit columns. Join tables get a unique index on their foreign-key pair.

## API changes

See `docs/architecture/api.md` § Phase 2.

- **New:** `/tags`, `/assets/{uid}/tags`, `/assets/{uid}/versions[/{version}]`, `/assets/{uid}/favorite`, `/assets/{uid}/view`, `/search`.
- **`/assets`:** gains `tag` and `hasDocs` filters, and its summaries gain `tags`, `currentVersion`, `viewCount` and `isFavorite`.
- **`/dashboard/summary`:** gains `favorites` and `frequentlyAccessed`.
- **`POST /assets`:** now creates version 1.0.0.

## Tests performed (2026-12-01, this machine)

| Check | Result |
|---|---|
| `dotnet build backend/CodeAtlas.slnx` (warnings are errors) | succeeded |
| `dotnet test --solution backend/CodeAtlas.slnx` (SQLite in memory) | 118 passed, 0 failed (48 in Phase 1). Includes loading the **real** `seed/` folder: 68 assets, all Private, none visible anonymously |
| `dotnet ef migrations has-pending-model-changes` (App, Logs) | no changes |
| `npm run ci:check`, `npm test`, `npm run build` | pass; 61 tests in 12 files (24 in Phase 1) |
| `npm run check:compliance` | clean; one review note per new test file that mocks the router ("layout only", reason given) |
| `npm run check:leaks` (34 private terms) | clean |
| `npm ci` with the new lockfile; `npm audit --omit=dev` | succeeds; 0 vulnerabilities |
| Seed source type-check (`tsc --strict`, 74 of 78 `.ts`/`.tsx` files; the 4 excluded need packages this app does not install: chart.js, react-router-dom, framer-motion, the template's `../client`) | exit 0 |
| API smoke over HTTP on SQLite with `Seed:ContentPath` | 13/13 (see below) |

The smoke run checked:

- 68 seed assets present for the owner, all Private, none for visitors
- register gives 1.0.0, and a content save gives 1.1.0
- history lists 1.1.0 and 1.0.0
- search finds the asset by tag and by doc text
- favorite and frequently accessed appear on the dashboard
- a seeded asset has its files and docs
- a stale `baseVersion` returns 409
- an anonymous write returns 401

**Defect found and fixed during the phase:** the seeder ordered seeds by their number of asset dependencies, which failed for dependency chains (`image-viewer` → `viewer-toolbar`). A fixture reproducing it failed the same way first; the fix imports in dependency order at any depth (commit `a6162c9`, root cause in the message).

## Known limitations

- **Not verified here:** Postgres (real migrations, `jsonb` columns, the `LOWER()`-based search) is checked only by GitHub CI, and nothing has been pushed yet (R-03).
- **Not verified here:** the UI was checked with component tests, type-check and build, not by clicking through it in a browser.
- File content is edited in a plain textarea until Monaco arrives in Phase 3.
- Search uses `LOWER(…) LIKE` over names, summaries, tags and docs. That is fine for a personal library; full-text search is a Phase 8 performance item if needed.
- View counts are approximate: one per detail-page visit, rate limited per IP, not deduplicated per visitor.
- `status-badge` (seed) assumes a `warning` colour token that this app's theme does not define. This is noted in the asset's docs.
- The CI leak guard still lacks the `LEAK_TERMS` repository secret (it passes with a notice); the local check used the private list.
- Seed assets that depend on chart.js, react-router-dom or framer-motion are stored as data. They cannot be previewed until Phase 4's dependency allow-list includes those packages.

## Remaining work

Phase 3 (Interactive editor), per `roadmap.md` and its scope details. Ask about the Monaco wrapper and the panel library first. To reach `development`: push and open the PR when the owner says so, then confirm the Postgres CI jobs.
