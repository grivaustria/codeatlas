# CodeAtlas

**Your engineering knowledge, organized and reusable.** A personal library of reusable components, helpers, hooks, snippets and their documentation, with a browser editor and a live preview, all on one asset model. One owner edits; anyone can read the assets marked Public.

- **Library:** register assets with versions, files, documentation, examples, dependencies and a licence; Public or Private; tags, categories and Ctrl+K search.
- **Editor:** Monaco with a file tree, tabs and IntelliSense; drafts saved on the server; versions with diff and restore.
- **Preview:** React/TypeScript and HTML/CSS/JS run in Sandpack's frame on a separate origin, never inside the app.
- **Import and export:** ZIP/JSON import with a preview and a confirm step; ZIP export; a source npm package for components, hooks and helpers.
- **Server runs (optional):** C#, Python and SQL in throw-away Docker containers through a separate worker. Off in production until a dedicated worker host exists.

## Stack

| Part | Technology |
|---|---|
| Web app | React 19, Vite 7, Tailwind 4, shadcn/ui, TanStack Query and Router, React Hook Form + Zod |
| API | ASP.NET Core (.NET 10), EF Core 10, PostgreSQL 17 (SQLite for tests and Docker-less local runs) |
| Worker | .NET 10 worker service + the docker CLI |
| Tests | Vitest + Testing Library, xUnit v3, Playwright + axe |

Node 22 (`.nvmrc`) and the .NET SDK in `backend/global.json`.

## Run it locally

```sh
npm ci
dotnet restore backend/CodeAtlas.slnx

# With Docker: Postgres from docker-compose.yml
docker compose up -d db
dotnet run --project backend/src/CodeAtlas.Api

# Without Docker: SQLite files under backend/src/CodeAtlas.Api/App_Data/
dotnet run --project backend/src/CodeAtlas.Api --launch-profile http-sqlite

npm run dev            # http://localhost:5173, /api proxied to http://localhost:5000
```

In Development the API migrates and seeds on start, creates a signing key per run and prints a one-time owner password unless `Owner:Password` is set in user-secrets. Server runs need the worker and Docker: `dotnet run --project backend/src/CodeAtlas.Worker` with the same database settings.

## Test

| What | Command |
|---|---|
| Format, types, lint | `npm run format`, then `npm run ci:check` |
| Unit and component tests | `npm test` |
| Backend tests | `dotnet test --solution backend/CodeAtlas.slnx` (SQLite; set `TEST_POSTGRES` for Postgres) |
| End-to-end | `npm run e2e` with `E2E_OWNER_USERNAME` and `E2E_OWNER_PASSWORD` set to throwaway values (12+ characters); Playwright starts the API and the production build itself |
| Quality gates | `npm run check:all`, `npm run check:licenses`, `npm run check:lazy` (after a build) |
| Performance (NFR-PERF-01) | `CODEATLAS_PERF_TESTS=1 TEST_POSTGRES=… dotnet test --project backend/tests/CodeAtlas.IntegrationTests --filter-class "*PerformanceTests"` |

CI runs all of these: `.github/workflows/frontend.yml` and `backend.yml`.

## Deploying

Production is a static web app on **Vercel**, the API container on **Render** and Postgres on **Neon**. The execution worker is not deployed, so server runs are off (`Execution__Enabled=false`).

`.github/workflows/deploy.yml` deploys a pushed `vX.Y.Z` tag (cut with `/release`), or the chosen ref on a manual run:

1. gates;
2. `migrate` against Neon's direct connection;
3. API image to GHCR;
4. Render deploy hook, then wait until `/api/health` reports the new version;
5. web app to Vercel;
6. a read-only smoke test of the live URLs (`e2e/smoke`).

A manual run is a dry run by default: it builds everything and deploys nothing.

**One-time setup (owner):**

| Where | What |
|---|---|
| Neon | A Postgres 17 project; note the **pooled** URL (API) and the **direct** URL (migrations) |
| Render | Web service from an existing image (`ghcr.io/<owner>/codeatlas-api`), health check `/api/health`, auto-deploy off; copy the deploy hook. Environment: `DATABASE_URL` (pooled), `Jwt__SigningKey` (64+ random characters), `Cors__AllowedOrigins__0` (the Vercel URL), `ForwardedHeaders__TrustAllProxies=true`, `ForwardedHeaders__ForwardLimit=1`, `Swagger__Enabled=false`, `Execution__Enabled=false` |
| Vercel | A project with Git deployments off (`vercel.json`); environment `VITE_API_BASE_URL` = the Render URL |
| GitHub environment `production` | Secrets `NEON_DIRECT_URL`, `RENDER_DEPLOY_HOOK`, `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, and `OWNER_PASSWORD` for the first deploy only (delete it afterwards). Variables `API_URL`, `APP_URL`, `OWNER_USERNAME`, `OWNER_EMAIL` |
| Every provider | Log retention of 30 days or less |

After the first deploy, check the client address behind Render's proxy: send a request with `X-Forwarded-For: 192.0.2.1` and confirm the API logs your own address, not that one.

**Rollback:**
- API: redeploy the previous image tag on Render. Migrations are additive, so an older API still runs.
- Web app: promote the previous deployment on Vercel.
- Data: Neon's point-in-time restore.

## Project layout

| Path | Holds |
|---|---|
| `src/` | The web app: `api/<module>/` (one module per API area), `pages/`, `components/`, `routes/router.tsx` |
| `backend/src/` | `CodeAtlas.Domain`, `.Application` (features), `.Infrastructure` (EF Core, execution), `.Api`, `.Worker` |
| `backend/tests/` | Unit and integration tests (xUnit v3) |
| `e2e/` | Playwright journeys, accessibility and keyboard suites, screenshots per step; `e2e/smoke` for live deployments |
| `scripts/` | Quality gates, licence and leak checks |

## Licence

All rights reserved: no licence is granted for this repository. Assets published in the app carry the licence their owner chose for each of them. Third-party notices: `public/third-party-notices.txt`.
