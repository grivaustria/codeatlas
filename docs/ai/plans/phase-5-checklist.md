# Phase 5 — Configuration playground: implementation checklist

> **Status:** Done · **Date:** 2026-12-01 · **Owner:** repo owner

Scope: `roadmap.md` Phase 5 and its scope details (FR-RUN-01 configurable props, FR-RUN-05, FR-SCR-01/02, FR-DASH-05). Owner decisions (2026-12-01): property schemas are part of the version snapshot; promote turns the scratch into the asset's workspace; object/array controls are validated JSON text (D-31…D-37 in `docs/ai/registers.md`).

## Backend
- [x] `AssetProperty` + migration `AddAssetProperties`; properties in the version snapshot, rules and fingerprint
- [x] Scratch workspaces: list, create, rename, archive/restore; Reset refused for scratch
- [x] Promote to asset (version 1.0.0 from the saved drafts, workspace becomes the asset's)
- [x] Integration tests

## Frontend
- [x] `src/components/configuration/` (kinds, Zod values schema, config panel, viewports, export)
- [x] Props in the preview (`/__codeatlas/props.json`), frame width
- [x] Asset detail: configuration panel in Preview, Configuration tab
- [x] Edit content: Properties section
- [x] Scratch pages, promote dialog, sidebar item, dashboard quick action
- [x] Editor: viewport bar, props panel, scratch toolbar (Promote, no Reset)
- [x] Tests

## Close
- [x] All gates green; HTTP smoke; `phase-5-report.md`; roadmap, registers, API, routes, ERD v2.3 + changelog
