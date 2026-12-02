# Tooling and CI foundation

> Installed by the `tooling-ci` pack. Works with `frontend-foundation` (repo root) and `aspnet-foundation` (`backend/`), alone or together.

## 1. Repo layout

```
<repo>/
├── src/ … package.json            frontend (frontend-foundation)
├── backend/ CodeAtlas.slnx …        API (aspnet-foundation)
├── docker-compose.yml             local Postgres (+ pgAdmin with --profile tools)
├── scripts/                       harness gates + check-leaks.mjs
├── docs/ai/                       harness docs, foundation guides, plans, ERD
└── .github/workflows/             frontend.yml, backend.yml
```

## 2. Branches and commits

- `main` is the released line; `development` is the base for work. Both are protected (`scripts/harness.config.json` → `protectedBranches`), so the `guard-bash` hook blocks commits on them.
- Work in a worktree per topic: `git worktree add ../<repo>.worktrees/<topic> -b feature/<topic> origin/development` (`docs/ai/06-story-to-pr.md`).
- One logical change per commit: `feat(<module>): …`, `fix(<module>): …`, `docs(<area>): …`. Follow CLAUDE.md §1 on attribution lines.
- Before every commit the precommit hook runs `npm run format`, `npm run ci:check` and `npm run check:leaks`. Run `npm run check:compliance` and `npm run check:all` before pushing.

## 3. Local services

```bash
docker compose up -d db                    # Postgres 17 on 127.0.0.1:5432 (codeatlas / codeatlas / codeatlas_dev)
docker compose --profile tools up -d       # + pgAdmin on http://127.0.0.1:5050
docker compose down                        # stop (data stays in the db-data volume; add -v to wipe it)
```

No Docker? Any local PostgreSQL 17 works: create the `codeatlas` role and database, or point `ConnectionStrings:App` at it with `dotnet user-secrets`. Integration tests do not need Postgres (they use SQLite in memory unless `TEST_POSTGRES` is set).

## 4. Leak guard

`scripts/check-leaks.mjs` fails when any tracked or new file contains a term from your **private denylist**: a former employer's or client's names, people, domains or product terms that must never enter this repo. The list itself never goes into any repo:

- **Locally**: keep it in a file outside every repo (e.g. `~/.config/leak-terms.txt`) and set `LEAK_TERMS_FILE` to its path in your shell profile. The precommit hook and `npm run check:leaks` then use it.
- **CI**: store the same lines in the `LEAK_TERMS` repository secret; the `leaks` job in `.github/workflows/frontend.yml` runs the check on every push and PR.
- Format: one term per line, `#` comments; plain terms match case-insensitively; `/regex/flags` for patterns. Matches print as `term #N`, never the term.
- Without a list the check passes with a notice, so a fresh clone still works.

## 5. CI workflows

Two workflows: `frontend.yml` (everything outside the .NET backend) and `backend.yml`.

| Workflow / job | Runs | Required check? |
|---|---|---|
| `frontend.yml` / `build` | `ci:check` (type-check, lint, format), `npm test`, `npm run build` | yes |
| `frontend.yml` / `gates` | compliance on the PR diff, `check-all` against the baseline (PRs and manual runs only) | yes |
| `frontend.yml` / `leaks` | `check-leaks.mjs` with the `LEAK_TERMS` secret | yes |
| `backend.yml` | build (warnings = errors), tests on SQLite and on Postgres 17, migration drift, vulnerable packages, Docker build | yes, when `backend/` exists |

The harness installer still ships separate `ci.yml`, `quality-gates.yml` and `leak-guard.yml`; after a harness re-install, delete them again (their jobs live in `frontend.yml`).

Make them required status checks in the branch protection of `main` and `development`; until then they only report.

## 6. Secrets and configuration

| Where | What |
|---|---|
| `dotnet user-secrets` (backend, local) | `Jwt:SigningKey` (optional locally), `Owner:Password`, non-default connection strings |
| Environment variables (hosting) | `ConnectionStrings__App` or `DATABASE_URL`, `Jwt__SigningKey`, `Owner__UserName`, `Owner__Password`, `Cors__AllowedOrigins__0` |
| `.env.local` (frontend, git-ignored) | `VITE_API_BASE_URL` only when the API is on another origin (public, never a secret) |
| GitHub secrets | `LEAK_TERMS`, deployment credentials |

Never commit `.env*` (except `.env.example` with names only), never put secrets in `appsettings*.json` or any `VITE_*` variable.
