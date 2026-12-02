# ERD changelog

The only record of ERD versions, authors and dates. Rules and the update procedure: [README](README.md). The newest entry (a set or a check) is the **Last updated** date for the freshness rule.

## Current versions

| Module | Version | Since set |
|---|---|---|
| `codeatlas.md` | v2.6 | 8 |

## Set 1 — 2026-11-30 20:30 +08:00 — repo owner — source rev `docs/specs/srs.md` (2026-11-30)

Initial design: identity/audit (foundation), classification, assets and versions, editor and execution tables for all eight phases.

## Set 2 — 2026-12-01 09:00 +08:00 — repo owner — source rev Phase 2 (migrations `AddTags`, `AddAssetVersions`, `AddFavoritesAndViews`)

| Module | From → To | Change | Type |
|---|---|---|---|
| `codeatlas.md` | v1.0 → v2.0 | `AssetExample.Code` renamed `SampleCode` before it was ever built; doc sections gain `api` and `edgeCases` (D-14); Phase 2 tables marked built with their notes (indexes, delete behaviour, audit redaction, D-12/D-13) | MAJOR (rename) |

Unchanged modules: none (single module). Plans citing v1.0: none.

## Set 3 — 2026-12-01 18:00 +08:00 — repo owner — source rev Phase 3 (migration `AddWorkspaces`)

| Module | From → To | Change | Type |
|---|---|---|---|
| `codeatlas.md` | v2.0 → v2.1 | New table `WorkspaceFolder` (D-23); `EditorWorkspace.Revision` (concurrency token, D-20); `WorkspaceFile.SizeBytes`/`Sha256`; filtered unique index on `EditorWorkspace.AssetId`; editor tables marked built with delete behaviour and audit notes (D-21, D-22) | MINOR (additive) |

Unchanged modules: none (single module). Plans citing v2.0: none.

## Set 4 — 2026-12-01 21:00 +08:00 — repo owner — source rev Phase 4 (migration `AddPreviewDependencies`)

| Module | From → To | Change | Type |
|---|---|---|---|
| `codeatlas.md` | v2.1 → v2.2 | New table `PreviewDependency` (D-28); `EditorWorkspace.Template` values fixed to react-ts, vanilla-ts, static (D-26) | MINOR (additive) |

Unchanged modules: none (single module). Plans citing v2.1: none.

## Set 5 — 2026-12-01 23:00 +08:00 — repo owner — source rev Phase 5 (migration `AddAssetProperties`)

| Module | From → To | Change | Type |
|---|---|---|---|
| `codeatlas.md` | v2.2 → v2.3 | `AssetProperty` built (D-31, D-32: columns, jsonb on Postgres only, cascade); `EditorWorkspace.Kind` scratch in use (D-35, D-36), no column change | MINOR (additive) |

Unchanged modules: none (single module). Plans citing v2.2: none.

## Set 6 — 2026-12-01 23:30 +08:00 — repo owner — source rev Phase 6 (migration `AddRestoredFromVersion`)

| Module | From → To | Change | Type |
|---|---|---|---|
| `codeatlas.md` | v2.3 → v2.4 | `AssetVersion.RestoredFromVersionId` built (self-FK, nullable, no action, index; D-41); `ChangeDescription` rule noted (D-40) | MINOR (additive) |

Unchanged modules: none (single module). Plans citing v2.3: none.

## Checks

## Set 7 — 2026-12-02 10:00 +08:00 — repo owner — source rev Phase 7b (migration `AddExecution`)

| Module | From → To | Change | Type |
|---|---|---|---|
| `codeatlas.md` | v2.4 → v2.5 | `ExecutionJob` and `ExecutionResult` built (D-47): `FilesJson`, `EntryPath`, `WorkerName`, `CancelRequested` and the truncation flags added to the planned design; index (CreatedBy, Status) for the per-user limit; timestamps without time zone as elsewhere | MINOR (additive) |

Unchanged modules: none (single module). Plans citing v2.4: none.

## Set 8 — 2026-12-02 10:45 +08:00 — repo owner — source rev legal programme Phase 3a (migration `AddLicensing`)

| Module | From → To | Change | Type |
|---|---|---|---|
| `codeatlas.md` | v2.5 → v2.6 | `License` reference table built (seeded); `Asset.LicenseId` (FK, nullable, restrict), `CopyrightHolder`, `CopyrightYear` added; Public requires all three (D-54, `plans/legal-program.md` Phase 3) | MINOR (additive) |

Unchanged modules: none (single module). Plans citing v2.5: none.
