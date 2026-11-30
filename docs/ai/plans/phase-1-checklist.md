# Phase 1 — Foundation: implementation checklist

> **Status:** Done · **Date:** 2026-11-30 · **Owner:** repo owner

## Repository and tooling
- [x] Repo `codeatlas`, `main` + `development`, work on `feature/phase-1-foundation`
- [x] `_ai-harness` v1.6.0 installed with `react`, `aspnet-foundation`, `frontend-foundation`, `tooling-ci` (`--app-name CodeAtlas`)
- [x] CLAUDE.md and `harness.config.json` filled; gates baseline measured
- [x] Leak guard clean with the private denylist

## Documents (initial deliverables)
- [x] SRS `docs/specs/srs.md`
- [x] System architecture `docs/ai/01-architecture.md`
- [x] ERD `docs/ai/erd/codeatlas.md`
- [x] Frontend / backend architecture `docs/architecture/frontend.md`, `backend.md`
- [x] API spec `docs/architecture/api.md`
- [x] Screen inventory `docs/ai/02-route-catalog.md`
- [x] Security `docs/architecture/security.md`
- [x] Roadmap `docs/ai/plans/roadmap.md`
- [x] Decisions D-01… `docs/ai/registers.md`; seed backlog `docs/ai/plans/seed-backlog.md`

## Backend
- [x] Domain: `AssetType`, `Technology`, `Category` (self-parent), `Asset` (+ `Visibility`)
- [x] Configurations, filtered unique indexes, migration `AddLibraryCore`; drift check clean
- [x] Seeders: asset types (component, helper, hook, snippet), technologies
- [x] Services + controllers: asset types, technologies, categories, assets (CRUD, archive/restore, paging/filter/sort, anonymous Public-only), dashboard summary
- [x] Slug generator; in-use rules (409 `IN_USE`); category cycle rule
- [x] Unit + integration tests (CRUD, visibility, paging contract, 401s, audit)

## Frontend
- [x] API modules: `asset-types`, `technologies`, `categories`, `assets`, `dashboard`
- [x] Sidebar per FR-NAV-01 (later modules disabled with phase), owner-only items
- [x] Dashboard (stats, technology distribution, recent lists)
- [x] Library list per type (search, filters, sort, paging in URL), asset detail (overview), asset form
- [x] Categories page, Settings (asset types, technologies) with dialogs and archive/restore
- [x] Ctrl+K palette (assets + navigation)
- [x] Tests: forms, list states, signed-out controls, palette

## Close
- [x] All gates green; `phase-1-report.md` written
