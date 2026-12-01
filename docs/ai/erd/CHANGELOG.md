# ERD changelog

The only record of ERD versions, authors and dates. Rules and the update procedure: [README](README.md). The newest entry (a set or a check) is the **Last updated** date for the freshness rule.

## Current versions

| Module | Version | Since set |
|---|---|---|
| `codeatlas.md` | v2.0 | 2 |

## Set 1 — 2026-11-30 20:30 +08:00 — repo owner — source rev `docs/specs/srs.md` (2026-11-30)

Initial design: identity/audit (foundation), classification, assets and versions, editor and execution tables for all eight phases.

## Set 2 — 2026-12-01 09:00 +08:00 — repo owner — source rev Phase 2 (migrations `AddTags`, `AddAssetVersions`, `AddFavoritesAndViews`)

| Module | From → To | Change | Type |
|---|---|---|---|
| `codeatlas.md` | v1.0 → v2.0 | `AssetExample.Code` renamed `SampleCode` before it was ever built; doc sections gain `api` and `edgeCases` (D-14); Phase 2 tables marked built with their notes (indexes, delete behaviour, audit redaction, D-12/D-13) | MAJOR (rename) |

Unchanged modules: none (single module). Plans citing v1.0: none.

## Checks
