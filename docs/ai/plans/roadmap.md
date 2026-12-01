# CodeAtlas roadmap

> **Status:** Approved · **Date:** 2026-11-30 · **Owner:** repo owner

Each phase ends runnable, with tests, a phase report (`phase-N-report.md`: functionality, files, decisions, DB, API, tests run, limitations, remaining work) and its own approved plan before it starts.

| Phase | Delivers | Exit criteria |
|---|---|---|
| **1 Foundation** (done) | Repo on the `_ai-harness` foundations; docs (SRS, architecture, ERD, API, screens, security, roadmap); owner auth; app shell (collapsible sidebar, theme, Ctrl+K); asset types, technologies, categories (CRUD + archive); assets (metadata CRUD, paging/filtering, Public/Private); dashboard summary; CI | `ci:check`, tests, build, `dotnet build/test`, migrations drift check and leak check green; owner can register a Public asset that an anonymous visitor sees |
| **2 Asset management** (done, `phase-2-report.md`) | Tags; versions model (1.0.0 on register, new version on save); files, docs (Markdown editor + sanitized preview), examples, dependencies; helper/hook/snippet specifics; favorites and access counts; full Ctrl+K search; seed backlog import | Asset detail shows source, docs, examples, dependencies, history list; seed assets present |
| **3 Interactive editor** | Reusable `WorkspaceEditor`: file tree ops, Monaco tabs, IntelliSense with file URIs, toolbar + shortcuts, multi-file persistence, workspace restore, dirty indicators, editor settings | Open an asset → edit several files → save → reload restores tabs and layout |
| **4 Execution and preview** | Sandpack React/TS preview; sandboxed iframe for HTML/CSS/JS; console, compile diagnostics, status in the bottom panel; dependency allow-list | Preview updates on edit; frame cannot read the app (tested) |
| **5 Configuration playground** | Property schemas (8 kinds) and live controls; responsive viewports; configuration export; Scratch Workspace + promote to asset | Changing a control re-renders the preview; scratch → asset flow works |
| **6 Version management** | Version creation UI with semver bump and description; history; side-by-side diff; restore (as a new version) | Diff and restore tested end to end |
| **7 Advanced** | File/ZIP/JSON import with validation; exports; npm package generation (design → first cut); worker service + Docker isolation; C#/Python/SQL runtimes | Malicious ZIP and runaway job tests pass; a C# snippet runs isolated |
| **8 Production readiness** | Security review, performance pass (NFR-PERF), automated tests and E2E, deployment (SPA + API container + managed Postgres), user docs | Deployed; review findings closed |

## Scope details (owner's phase briefs, 2026-11-30)

Details each phase must include beyond its row above. The SRS, `docs/architecture/*` and the phase's own approved plan still apply.

- **Phase 2:** tags filter lists and Ctrl+K; Tags and Documentation sidebar items enabled; asset detail shows source (read-only, highlighted, copy), documentation (Markdown editor + sanitized preview, no raw HTML), examples, dependencies and the version history list; helper/hook parameters, return type and edge cases (FR-LIB-05/06); snippets in any language; an idempotent seed command; `check:leaks` on the seed result; ask before adding libraries.
- **Phase 3:** one lazy-loaded `WorkspaceEditor` (asset detail now, Scratch later); explorer creates/renames/deletes files and folders; Monaco models at `file:///workspace/<path>`; tabs with unsaved-change dots; resizable/collapsible panels (tree, editor, preview placeholder labelled Phase 4, bottom diagnostics); toolbar Save, Run (disabled until Phase 4), Format, Undo/Redo, Find, toggles, Download, Reset; Ctrl+S, Ctrl+Shift+F, Ctrl+P (Ctrl+Enter reserved); restore files, tabs, active file and layout from the server (no browser storage); saving a workspace saves drafts only; ask before choosing the Monaco wrapper and the panel library.
- **Phase 4:** ask Q-01 first; Sandpack preview from workspace files with auto refresh, compile errors and a per-template dependency allow-list; HTML/CSS/JS iframe per `security.md`; console, diagnostics and status in the bottom panel; Run (Ctrl+Enter) and the asset Preview section enabled; isolation tests; `security.md` updated with what was built.
- **Phase 5:** `AssetProperty` per version (jsonb on Postgres only); owner schema editor; configuration panel built from the schema (RHF + Zod) feeding preview props immediately; viewport presets; configuration export (JSON); Scratch list/create/open/run/promote (never auto-registered); Scratch sidebar item and dashboard quick action (FR-DASH-05).
- **Phase 6:** create a version from a workspace (suggested next number, required description, snapshot incl. properties, set current); history, version detail, per-file side-by-side diff; restore = a new version with `RestoredFromVersionId`; tests for semver, immutability, diff, restore, audit rows.
- **Phase 7:** three PRs: (a) import/export with validation, a preview of what will be imported and a confirm step; (b) worker service with one container per job and pluggable runtimes (C# first, then Python and SQL), container tests in a CI workflow job (no local Docker); (c) npm package generation design + first cut for one component asset. Malicious ZIP, timeout and network-block tests.
- **Phase 8:** ask Q-02 first; security review (reviewer/adversary agents, `/security-review`); 5,000-asset performance run; accessibility pass on every screen; Playwright E2E for the main journeys; migrations run in CI before deploy; deploy and smoke-test; README; release tag (`release-versioning`).
