# CodeAtlas — Software Requirements Specification

> **Status:** Approved · **Date:** 2026-11-30 · **Owner:** repo owner
> *Your engineering knowledge, organized and reusable.*

## 1. Purpose and scope

CodeAtlas is a personal engineering platform that preserves reusable implementations (UI components, helper functions, custom hooks, code snippets, patterns and their documentation) and makes them easy to find, configure, test and maintain. It has three systems on **one asset model**:

| System | Job |
|---|---|
| **Library** | Register, organise, document, version and find assets |
| **IDE** | Edit an asset's multi-file workspace in the browser (Monaco) |
| **Playground** | Run, preview and configure implementations in isolation; scratch work |

The first stack is React + TypeScript; the data model is language- and framework-agnostic (asset types, technologies and categories are data, not code).

**Users.** One **owner** (signs in; full write access). **Visitors** (anonymous) may read assets the owner marks **Public**. No self-registration.

**Out of scope (v1).** Multiple accounts and teams, comments, public publishing to package registries (npm generation is designed for, built in Phase 7), executing C#/Python/SQL before Phase 7, mobile apps.

## 2. Definitions

| Term | Meaning |
|---|---|
| Asset | Any registered reusable item; its **type** (Component, Helper, Hook, Snippet, …) is configurable data |
| Version | An immutable snapshot of an asset's files, docs, examples, properties and dependencies, labelled with a semantic version |
| Workspace | A multi-file project open in the editor: an asset version's working copy or a scratch project |
| Property schema | The dynamically defined configuration of a component (string, number, boolean, select, multi-select, color, object, array) |
| Execution job | One isolated run (preview build, test run, server-side execution) and its result |

## 3. Functional requirements

IDs: `FR-<AREA>-nn`. **Phase** = roadmap phase that delivers it (`docs/ai/plans/roadmap.md`).

### 3.1 Platform and access (AUTH, NAV)

| ID | Requirement | Phase |
|---|---|---|
| FR-AUTH-01 | The owner signs in with user name and password; sessions use a short-lived access token and a rotating refresh token | 1 |
| FR-AUTH-02 | Every write endpoint requires the owner; anonymous visitors can only read active Public assets and public reference data | 1 |
| FR-AUTH-03 | Signed-out visitors never see write controls | 1 |
| FR-NAV-01 | Collapsible sidebar: Dashboard, Components, Utilities, Custom Hooks, Snippets, Documentation, Scratch Workspace, Categories, Tags, Settings. Modules not yet built show disabled with their phase, never mock data | 1 |
| FR-NAV-02 | Global search with Ctrl+K across asset names, summaries, tags | 1 (names, summaries), 2 (tags, docs) |
| FR-NAV-03 | Light and dark themes, remembered per browser | 1 |

### 3.2 Dashboard (DASH)

| ID | Requirement | Phase |
|---|---|---|
| FR-DASH-01 | Totals: all assets and per asset type (components, helpers, hooks, snippets, …) | 1 |
| FR-DASH-02 | Recently added and recently modified assets | 1 |
| FR-DASH-03 | Frequently accessed and favorite assets | 2 |
| FR-DASH-04 | Technology distribution | 1 |
| FR-DASH-05 | Quick actions: register an asset, open the Scratch Workspace | 1 (register), 5 (scratch) |

### 3.3 Library (LIB)

| ID | Requirement | Phase |
|---|---|---|
| FR-LIB-01 | Register, edit, archive and restore assets (name, slug, summary, type, category, technology, visibility) | 1 |
| FR-LIB-02 | Server-side paging, sorting and filtering by type, category, technology, tag, visibility, archived, text | 1 (no tag), 2 (tag) |
| FR-LIB-03 | Asset detail page: overview, interactive preview, configuration panel, type definitions, source, usage examples, dependencies, documentation, version history | 1 (overview), 2–6 (rest) |
| FR-LIB-04 | Component properties: dynamically defined (string, number, boolean, select, multi-select, color, object, array); changes update the preview immediately | 5 |
| FR-LIB-05 | Helper functions: name, description, parameters, return type, source, dependencies, examples, input/output examples, unit tests, edge cases, copy to clipboard | 2 |
| FR-LIB-06 | Custom hooks: type definitions, dependencies, examples, source, documentation | 2 |
| FR-LIB-07 | Snippets: any language, syntax highlighting, copy, Markdown docs, tags, search | 2 |
| FR-LIB-08 | Favorites and access counts | 2 |
| FR-LIB-09 | Seed backlog imported: personal-project assets as real source; work-derived patterns only as generic rewrites (`docs/ai/plans/seed-backlog.md`) | 2 |

### 3.4 Documentation (DOC)

| ID | Requirement | Phase |
|---|---|---|
| FR-DOC-01 | Per-asset Markdown sections: Overview, Purpose, Installation, Dependencies, Configuration, Usage, Examples, Limitations, Changelog | 2 |
| FR-DOC-02 | Markdown editor with live preview; rendered output is sanitized | 2 |

### 3.5 Classification (CAT, TAG, TYPE, TECH)

| ID | Requirement | Phase |
|---|---|---|
| FR-CAT-01 | Create, edit, archive, restore categories; categories may nest (parent) | 1 |
| FR-TYPE-01 | Asset types are configurable data (seeded: Component, Helper, Hook, Snippet) | 1 |
| FR-TECH-01 | Technologies are configurable data (seeded: React, TypeScript, JavaScript, C#, SQL, CSS) | 1 |
| FR-TAG-01 | Create, rename, archive tags; assign many tags to an asset; filter by tags | 2 |

### 3.6 Editor (EDIT) — one reusable editor for every asset type and scratch

| ID | Requirement | Phase |
|---|---|---|
| FR-EDIT-01 | VS Code-like layout: file explorer (create, rename, delete, select files and folders), Monaco centre with tabs, preview right, console/diagnostics/tests bottom; panels resize and collapse | 3 |
| FR-EDIT-02 | Monaco: syntax highlighting, IntelliSense, TS diagnostics, folding, search/replace, go to definition, references, rename, format, undo/redo; proper file URIs for module resolution | 3 |
| FR-EDIT-03 | Toolbar and shortcuts: Save (Ctrl+S), Run (Ctrl+Enter), Format (Ctrl+Shift+F), Quick open (Ctrl+P), Find, toggles, Download, Reset | 3 |
| FR-EDIT-04 | Multi-file workspaces with nested folders; persisted; restored on reopen; unsaved-change indicators | 3 |

### 3.7 Preview and execution (RUN)

| ID | Requirement | Phase |
|---|---|---|
| FR-RUN-01 | React/TypeScript live preview with Sandpack: multi-file, auto refresh, compile errors, permitted npm dependencies, configurable props | 4 |
| FR-RUN-02 | HTML/CSS/JS preview in a sandboxed iframe that cannot reach the parent application | 4 |
| FR-RUN-03 | Console output, compile diagnostics, test results, execution status in the bottom panel | 4 |
| FR-RUN-04 | Pluggable server-side execution (C#, Python, SQL) in isolated workers with time, CPU, memory and network limits; never inside the API process | 7 |
| FR-RUN-05 | Responsive preview viewports | 5 |

### 3.8 Scratch Workspace (SCR)

| ID | Requirement | Phase |
|---|---|---|
| FR-SCR-01 | Create, edit, run and save scratch projects (multi-file) | 5 |
| FR-SCR-02 | Promote a scratch project to a registered asset (Scratch → Test → Register → Document → Version); scratch projects are never auto-registered | 5 |

### 3.9 Versions (VER)

| ID | Requirement | Phase |
|---|---|---|
| FR-VER-01 | Semantic versions (MAJOR.MINOR.PATCH) with a description per version; one current version per asset | 2 (model, 1.0.0 on register), 6 (UI) |
| FR-VER-02 | Saving never overwrites history: a change creates a new version | 2 |
| FR-VER-03 | Compare any two versions' sources (diff); restore a previous version (creates a new version copied from it) | 6 |

### 3.10 Import and export (IO)

| ID | Requirement | Phase |
|---|---|---|
| FR-IO-01 | Upload single source files and ZIP projects; JSON metadata import; validated before registration | 7 |
| FR-IO-02 | Download source, export collections, documentation and configuration | 7 |
| FR-IO-03 | Generate an npm package from an asset (future) | 7 |

## 4. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-SEC-01 | Code stored in the database is untrusted data: never evaluated by the API, rendered only as text, executed only in a sandbox (`docs/architecture/security.md`) |
| NFR-SEC-02 | Uploads are validated by size, extension, MIME type and content; ZIPs by entry count, total size, path traversal and allowed types |
| NFR-SEC-03 | No secrets in the repo, in client-bundled env vars or in logs; no internal errors returned to clients |
| NFR-SEC-04 | No code, names or domain terms from work or employer repositories (enforced by the leak guard) |
| NFR-PERF-01 | List endpoints page in the database (≤ 100 rows); dashboard and list responses under 300 ms p95 locally with 5,000 assets |
| NFR-PERF-02 | Monaco and Sandpack load lazily, only on editor/preview routes |
| NFR-A11Y-01 | WCAG 2.1 AA: labels, focus order and rings, keyboard-reachable panels, roles in tests |
| NFR-QUAL-01 | Strict TypeScript (no `any` without a written reason), warnings-as-errors C#, the harness compliance rules, tests next to every important behaviour |
| NFR-OPS-01 | The app is runnable after every phase; schema changes only through additive EF Core migrations |
| NFR-DATA-01 | Every table has a surrogate `<Entity>Id` key (join tables too) and `CreatedBy`, `CreatedAt`, `UpdatedBy`, `UpdatedAt`, `DeviceName`, `IPAddress`; every change is audited |

## 5. Constraints and assumptions

- Stack fixed by the brief: React/TS/Vite/Tailwind/shadcn/Monaco/TanStack Query/RHF/Zod; ASP.NET Core/EF Core/PostgreSQL; Sandpack; Docker for isolation. Built on the `_ai-harness` foundations (`docs/ai/foundation-*.md`).
- Single-owner deployment; the database is PostgreSQL 17 (SQLite only inside automated tests).
- Router: TanStack Router (decision D-03).
