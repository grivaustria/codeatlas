# Phase 7 — Advanced: implementation checklist

> **Status:** In progress · **Date:** 2026-12-01 · **Owner:** repo owner

Scope: `roadmap.md` Phase 7 and its scope details (FR-IO-01/02/03, FR-RUN-03/04, NFR-SEC-01/02), delivered as three PRs. Owner decisions (2026-12-01): import re-sends the upload on confirm (nothing stored); the worker drives the docker CLI (no new library); SQL runs on SQLite in the container; the npm first cut is a source `.tgz` (D-43…D-50 in `docs/ai/registers.md`).

## PR (a) — Import and export
- [x] Safe archive reader (D-45) and source file rules; malicious ZIP unit tests
- [x] Import preview and confirm API (D-43, D-44); integration tests
- [x] Version, workspace, collection and docs export API (D-46); export → import round trip
- [x] Import page (upload → preview → edit → confirm)
- [x] Export buttons (asset detail, version page, editor toolbar, assets list)

## PR (b) — Execution worker
- [x] `ExecutionJob` / `ExecutionResult` + migration `AddExecution`; enqueue, status, cancel API (D-47)
- [x] Worker service, docker runner with the D-48 isolation flags; runtimes dotnet, python, sql (D-49)
- [x] Runtime images and the `worker-containers` CI job (C# runs isolated; timeout, network, memory, pids, output cap): official images (D-49); results come from CI only
- [x] Run from the editor (Ctrl+Enter) with polling and Cancel

## PR (c) — npm package
- [ ] Design `docs/architecture/npm-packages.md`
- [ ] Source package download (D-50)

## Close
- [ ] All gates green; HTTP smoke; `phase-7-report.md`; roadmap, registers, API, routes, ERD v2.5 + changelog
