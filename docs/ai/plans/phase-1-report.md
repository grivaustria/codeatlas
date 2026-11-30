# Phase 1 — Foundation: report

> **Status:** Done (pending owner review) · **Date:** 2026-11-30 · **Owner:** repo owner · Branch `feature/phase-1-foundation` (pushed to the private GitHub repo; not merged)

## Implemented functionality

- **Repo and tooling:** new repo on the `_ai-harness` v1.6.0 foundation packs (`react`, `aspnet-foundation`, `frontend-foundation`, `tooling-ci`); CLAUDE.md filled; gates baseline measured; leak guard clean against the private denylist.
- **Docs:** SRS, system architecture, ERD (all phases), frontend/backend architecture, API spec, screen inventory, security architecture, roadmap, checklist, decisions D-01…D-11, seed backlog.
- **Auth (foundation):** owner sign-in, rotating refresh tokens, `/auth/me`, owner bootstrap; visitors read only.
- **Classification:** asset types and technologies (seeded, configurable), nestable categories with cycle guard; create, edit, archive, restore; in-use protection (409 `IN_USE`).
- **Assets:** metadata CRUD, archive/restore, unique slugs, Public/Private; server-side paging, sort whitelist, search and filters; anonymous visitors only ever get active Public assets (enforced on the server).
- **Dashboard:** totals per type, technology distribution, recently added/modified (Public-only for visitors).
- **UI:** collapsible sidebar with every §10 module (later modules disabled with their phase), light/dark theme, Ctrl+K palette (assets + pages), dashboard, library lists per section (URL-synced filters/sort/paging), asset detail (overview; later sections labelled by phase), asset form (RHF + Zod), categories and settings with dialogs; owner-only controls hidden from visitors.

## Files

| Area | Main files |
|---|---|
| Backend domain | `backend/src/CodeAtlas.Domain/Classification/ClassificationEntities.cs`, `Assets/Asset.cs` |
| Backend use cases | `Application/Features/{AssetTypes,Technologies,Categories,Assets,Dashboard}/*Service.cs`, `Common/Text/SlugGenerator.cs`, `Common/Paging/ListResult.cs` |
| Persistence | `Infrastructure/Persistence/Configurations/LibraryConfigurations.cs`, migration `*_AddLibraryCore` |
| API | `Api/Controllers/ClassificationControllers.cs`, `AssetsController.cs` |
| Frontend API | `src/api/{classification,assets,dashboard}/` (5-file split), `src/constants/{endpoints,library-sections}.ts` |
| Frontend UI | `src/pages/{dashboard,library,assets/detail,assets/form,categories,settings}/`, `src/components/shared/{asset-rows,command-palette}.tsx`, `src/components/ui/{dialog,native-select,textarea,badge}.tsx`, `src/layouts/nav-items.ts`, `src/routes/router.tsx` |
| Tests | `backend/tests/CodeAtlas.IntegrationTests/LibraryTests.cs`, `UnitTests/SlugGeneratorTests.cs`, `src/test/pages/{dashboard,library,assets}/…` |

## Architectural decisions

D-01…D-11 in `docs/ai/registers.md`; notably D-08 (harness React layout instead of `src/features/`), D-09 (server-side Public filtering), D-10 (SQLite locally, Postgres in CI).

## Database changes

Migration `AddLibraryCore` (additive): `AssetType`, `Technology`, `Category` (self FK), `Asset` (FKs to type, category, technology), filtered unique indexes on codes/slugs among active rows, audit columns + `Uid` on all. Drift check: no pending model changes (both contexts).

## API changes

Phase 1 rows of `docs/architecture/api.md`: `/assetTypes`, `/technologies`, `/categories` (list/get anonymous; create/update/archive/restore owner), `/assets` (anonymous Public reads; owner writes), `/dashboard/summary`.

## Tests performed (2026-11-30, this machine)

| Check | Result |
|---|---|
| `dotnet build backend/CodeAtlas.slnx` (warnings are errors) | succeeded |
| `dotnet test --solution backend/CodeAtlas.slnx` (SQLite in memory) | 48 passed, 0 failed |
| `dotnet ef migrations has-pending-model-changes` (App, Logs) | no changes |
| `npm run ci:check` (type-check, lint, format) | pass |
| `npm test` | 24 passed |
| `npm run build` | pass |
| `npm run check:compliance` | clean (3 review notes: router mocks, reasons given) |
| `npm run check:leaks` (34 private terms) | clean |
| GitHub Actions (first push): Backend CI — build + tests on SQLite, **tests on Postgres 17 with the real migrations**, migration drift, vulnerable packages, Docker image; CI (ci:check, tests, build); Leak guard | pass |
| API smoke on SQLite via HTTP: owner creates Public + Private asset; visitor sees only Public; dashboard 1 vs 2; anonymous write 401; Swagger 200 | pass |

## Known limitations

- Postgres is verified in CI only (no Docker or Postgres on this machine); `docker compose` itself is untested here. (R-03)
- The UI was verified by component tests, type-check and build, not by clicking through it in a browser.
- Lists of reference data load the first 100 rows (enough for Phase 1; pickers with search come with Phase 2 if needed).
- The `LEAK_TERMS` repository secret is not set yet, so the CI leak guard passes with a notice; the local check uses the private list.

## Remaining work

Phase 2 (`docs/ai/plans/roadmap.md`): tags, versions model, files/docs/examples/dependencies, favorites and access counts, full search, seed backlog import.
