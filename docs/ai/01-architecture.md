# CodeAtlas — system architecture

> Owner: repo owner. Measured on 2026-11-30 against `feature/phase-1-foundation`. Requirements: `docs/specs/srs.md`. Detail: `docs/architecture/{frontend,backend,api,security}.md`, ERD `docs/ai/erd/codeatlas.md`.

## 1. Context

```
           Owner (signed in)            Visitor (anonymous, Public assets only)
                 │                                   │
                 ▼                                   ▼
        ┌────────────────────── Browser (SPA) ──────────────────────┐
        │  Library UI · Editor (Monaco) · Preview frames            │
        │      │ apiRequest (JSON, JWT)        │ postMessage only    │
        └──────┼───────────────────────────────┼────────────────────┘
               ▼                               ▼
     ASP.NET Core API (modular monolith)   Sandboxed preview origin
     Library · Editor · Execution queue    (Sandpack bundler / iframe sandbox,
               │                            no same-origin, no API token)
               ▼
     PostgreSQL 17  (schemas: app, logs)
               │
               ▼  ExecutionJob rows (Phase 7)
     Execution workers (Docker: --network none, CPU/memory/time limits)
```

## 2. Three systems, one asset model

| System | Owns | Shares |
|---|---|---|
| Library | `Asset`, `AssetType`, `Category`, `Technology`, `Tag`, `AssetVersion` and its children (files, docs, examples, properties, dependencies), favorites | everything starts from `Asset` / `AssetVersion` |
| IDE | `EditorWorkspace`, `WorkspaceFile`, `WorkspaceSession` | a workspace is either a working copy of an asset version or a scratch project |
| Playground | preview configuration (from `AssetProperty`), `ExecutionJob`, `ExecutionResult` | runs the same files the IDE edits |

**Responsibilities are separate:** Monaco *edits*, TypeScript workers in the browser *type-check*, Sandpack's bundler *compiles and previews* React/TS in an isolated frame, isolated workers *execute* server-side languages. The API stores and serves; it never compiles or executes stored code.

## 3. Key flows

1. **Register** (Phase 1–2): owner submits metadata → `Asset` + version 1.0.0 (Phase 2) → files/docs added through the editor.
2. **Edit and save** (Phase 3): editor loads a workspace (files from the current version) → Ctrl+S saves the workspace (drafts) → "Create version" snapshots it as a new immutable `AssetVersion` (Phase 6 UI).
3. **Preview** (Phase 4–5): workspace files + property values → Sandpack (React/TS) or sandboxed iframe (HTML/CSS/JS) → console/errors reported back by `postMessage`.
4. **Scratch → asset** (Phase 5): scratch workspace → validate (tests/preview) → register → document → version.
5. **Server-side run** (Phase 7): API inserts an `ExecutionJob` → a worker container claims it, runs with limits, writes `ExecutionResult` → UI polls.

## 4. Deployment view (target)

| Piece | Where |
|---|---|
| SPA | static hosting (any CDN) |
| API | container (`backend/Dockerfile`) behind TLS |
| Database | managed PostgreSQL 17 |
| Preview origin | separate origin from the app (Sandpack's hosted bundler or a self-hosted one) |
| Workers | Docker host with no network for jobs (Phase 7) |

Local development: `docker compose up -d db`, `dotnet run` (API :5000), `npm run dev` (SPA :5173, proxies `/api`).

## 5. Decisions

See `docs/ai/registers.md` (D-01…). The most structural: D-02 build on the `_ai-harness` foundations; D-04 modular monolith with feature folders; D-05 immutable versions; D-06 code is untrusted data; D-07 JSONB only for genuinely dynamic data.
