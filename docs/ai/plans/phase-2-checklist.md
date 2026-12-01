# Phase 2 — Asset management: implementation checklist

> **Status:** Done · **Date:** 2026-11-30 · **Owner:** repo owner

Scope: `roadmap.md` Phase 2 and its scope details. Owner decisions (2026-11-30): libraries `react-markdown`, `remark-gfm`, `rehype-sanitize`, `prism-react-renderer`; the owner picks the semver bump on save (patch preselected); seed = curated subset plus all generic patterns; seeded assets are Private; helper/hook docs add the `api` and `edgeCases` sections (D-12…D-17, R-04 in `docs/ai/registers.md`).

## Backend
- [x] Tags: `Tag`, `AssetTag` (own key, unique FK pair), migration `AddTags`; `/tags` CRUD + archive/restore; anonymous sees tags in Public use only (D-16)
- [x] Versions: `AssetVersion`, `AssetFile`, `AssetDocumentation`, `AssetExample`, `AssetDependency`, `Asset.CurrentVersionId`, migration `AddAssetVersions`
- [x] Register creates 1.0.0; `POST /assets/{uid}/versions` snapshot with bump, `baseVersion` (409), no-change (400) (D-13)
- [x] `SemanticVersion`, `AssetPath`, `LanguageMap` with unit tests
- [x] Favorites, `ViewCount`/`LastViewedAt` (D-12), migration `AddFavoritesAndViews`
- [x] `/search` (names, summaries, tags, docs); asset filters `tag`, `hasDocs`; dashboard `favorites`, `frequentlyAccessed`
- [x] Bulky columns redacted from the audit log
- [x] Content seeder (`Seed:ContentPath`, idempotent by slug) (D-17)
- [x] Integration tests per feature

## Frontend
- [x] Libraries installed; `markdown-view` (D-15), `code-block` with copy
- [x] API modules `tags`, `versions`, `search`; `assets`/`dashboard` extended
- [x] Tags page, tag picker in the asset form, tag filter in lists; sidebar Tags enabled
- [x] Asset detail tabs: overview, source, documentation (owner edit + preview), examples, dependencies, tests, history; favorite toggle; view ping
- [x] Content editor + save-version dialog (bump, description, unsaved-changes guard)
- [x] Documentation page; sidebar Documentation enabled
- [x] Dashboard favorites + frequently accessed; Ctrl+K via `/search`
- [x] Tests (sanitizer, tabs, editor validation, save dialog, tags, palette, dashboard)

## Seed
- [x] `seed/` format + README; personal-project assets (curated)
- [x] Generic pattern assets written from scratch
- [x] Seed folder loads in an integration test; `check:leaks` clean

## Close
- [x] All gates green; `phase-2-report.md`; roadmap, registers, API, routes, ERD v2.0 + changelog updated
