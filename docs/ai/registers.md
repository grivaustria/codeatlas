# Registers: risks, decisions, open questions

> Owner: repo owner. Update when: a risk is found or closed, a decision is made, a question is raised or answered. IDs are stable; never reuse one.

## Risks

| ID | Risk | Where | Rule the AI must follow | Status |
|---|---|---|---|---|
| R-01 | Work/employer code, names or domain terms enter the library through the seed backlog | `docs/ai/plans/seed-backlog.md`, all assets | Rewrite work-derived patterns from scratch with generic names; run `npm run check:leaks` before every commit | Open |
| R-02 | Stored code executed in the app context (XSS, token theft) | preview, docs rendering | Code is data: render as text; run only in a separate-origin sandbox without `allow-same-origin`; never post tokens into frames | Open |
| R-03 | No local Docker/Postgres on the dev machine: Postgres-only behaviour (jsonb, migrations) untested locally | backend | Run integration tests on SQLite locally and on Postgres in CI; report Postgres checks as not verified until CI or Docker runs them | Open |

## Decisions

| ID | Decision | Date | By (role) | Notes |
|---|---|---|---|---|
| D-01 | Single owner edits; anonymous visitors read Public assets only | 2026-11-30 | owner | `docs/architecture/security.md` |
| D-02 | Build on the `_ai-harness` v1.6.0 foundation packs; improve foundations in the kit, not here | 2026-11-30 | owner | |
| D-03 | TanStack Router (code-based) for routing | 2026-11-30 | owner | brief named no router; same as the frontend foundation |
| D-04 | Modular monolith: Domain / Application (feature folders) / Infrastructure / Api | 2026-11-30 | owner | brief §8 |
| D-05 | Asset versions are immutable; restore creates a new version | 2026-11-30 | owner | brief §6 |
| D-06 | Stored code is untrusted data; the API never compiles or executes it | 2026-11-30 | owner | brief §11 |
| D-07 | `jsonb` only for genuinely dynamic data (property schemas, layouts, example I/O); configured on Postgres only so SQLite tests still run | 2026-11-30 | owner | |
| D-08 | Frontend keeps the harness React layout (`src/api/<module>`, `src/pages/…`) instead of `src/features/<f>`, so compliance rules apply unchanged | 2026-11-30 | owner | mapping in `docs/architecture/frontend.md` §1 |
| D-09 | Asset types, technologies and categories are anonymous-readable reference data; asset reads filter to Public for anonymous viewers on the server | 2026-11-30 | owner | |
| D-10 | Integration tests run on SQLite in memory locally and on Postgres 17 in CI (`TEST_POSTGRES`) | 2026-11-30 | owner | R-03 |
| D-11 | Seed content: real source only from personal projects; work-derived patterns only as generic rewrites | 2026-11-30 | owner | R-01 |

## Open questions

The SessionStart hook prints every row whose last column is `Yes`.

| ID | Open question | Owner (role) | Blocking? |
|---|---|---|---|
| Q-01 | Preview bundler: Sandpack's hosted bundler or self-hosted (Phase 4)? | owner | No |
| Q-02 | Hosting target for the API and database (Phase 8)? | owner | No |
