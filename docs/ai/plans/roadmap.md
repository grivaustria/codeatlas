# CodeAtlas roadmap

> **Status:** Approved · **Date:** 2026-11-30 · **Owner:** repo owner

Each phase ends runnable, with tests, a phase report (`phase-N-report.md`: functionality, files, decisions, DB, API, tests run, limitations, remaining work) and its own approved plan before it starts.

| Phase | Delivers | Exit criteria |
|---|---|---|
| **1 Foundation** | Repo on the `_ai-harness` foundations; docs (SRS, architecture, ERD, API, screens, security, roadmap); owner auth; app shell (collapsible sidebar, theme, Ctrl+K); asset types, technologies, categories (CRUD + archive); assets (metadata CRUD, paging/filtering, Public/Private); dashboard summary; CI | `ci:check`, tests, build, `dotnet build/test`, migrations drift check and leak check green; owner can register a Public asset that an anonymous visitor sees |
| **2 Asset management** | Tags; versions model (1.0.0 on register, new version on save); files, docs (Markdown editor + sanitized preview), examples, dependencies; helper/hook/snippet specifics; favorites and access counts; full Ctrl+K search; seed backlog import | Asset detail shows source, docs, examples, dependencies, history list; seed assets present |
| **3 Interactive editor** | Reusable `WorkspaceEditor`: file tree ops, Monaco tabs, IntelliSense with file URIs, toolbar + shortcuts, multi-file persistence, workspace restore, dirty indicators, editor settings | Open an asset → edit several files → save → reload restores tabs and layout |
| **4 Execution and preview** | Sandpack React/TS preview; sandboxed iframe for HTML/CSS/JS; console, compile diagnostics, status in the bottom panel; dependency allow-list | Preview updates on edit; frame cannot read the app (tested) |
| **5 Configuration playground** | Property schemas (8 kinds) and live controls; responsive viewports; configuration export; Scratch Workspace + promote to asset | Changing a control re-renders the preview; scratch → asset flow works |
| **6 Version management** | Version creation UI with semver bump and description; history; side-by-side diff; restore (as a new version) | Diff and restore tested end to end |
| **7 Advanced** | File/ZIP/JSON import with validation; exports; npm package generation (design → first cut); worker service + Docker isolation; C#/Python/SQL runtimes | Malicious ZIP and runaway job tests pass; a C# snippet runs isolated |
| **8 Production readiness** | Security review, performance pass (NFR-PERF), automated tests and E2E, deployment (SPA + API container + managed Postgres), user docs | Deployed; review findings closed |
