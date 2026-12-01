# Phase 6 — Version management: implementation checklist

> **Status:** Done · **Date:** 2026-12-01 · **Owner:** repo owner

Scope: `roadmap.md` Phase 6 and its scope details (FR-VER-01 UI, FR-VER-03). Owner decisions (2026-12-01): files are edited only in the editor workspace; a change description is required for every new version (D-38…D-42 in `docs/ai/registers.md`).

## Backend
- [x] Required descriptions; `RestoredFromVersionId` + migration `AddRestoredFromVersion`
- [x] Restore and compare endpoints
- [x] Create a version from the editor workspace
- [x] Integration tests (semver, immutability, diff, restore, audit rows)

## Frontend
- [x] Version dialog requires a description; editor Create version (Ctrl+Shift+S)
- [x] History actions, version detail route, restore
- [x] Compare route with a side-by-side diff (Monaco DiffEditor)
- [x] Edit content without the Files part
- [x] Tests

## Close
- [x] All gates green; HTTP smoke; `phase-6-report.md`; roadmap, registers, API, routes, ERD v2.4 + changelog
