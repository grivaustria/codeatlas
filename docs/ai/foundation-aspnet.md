# ASP.NET Core backend foundation

> Installed by the `aspnet-foundation` pack into `backend/`. This guide is the contract every feature follows; change it here (and in the kit) rather than drifting per feature.

## 1. Stack

| Piece | Version (pinned in `backend/Directory.Packages.props`, `global.json`) |
|---|---|
| .NET SDK / runtime | 10.0 (`rollForward: latestFeature`) |
| EF Core + Npgsql | 10.0.x / 10.0.x (PostgreSQL 17 in every environment) |
| EF Core SQLite | 10.0.x (fast local integration tests only) |
| Auth | JWT bearer (HMAC-SHA256), rotating refresh tokens |
| Logging / API docs | Serilog, Swashbuckle (OpenAPI) |
| Tests | xunit.v3, Microsoft.AspNetCore.Mvc.Testing |

Build settings (`Directory.Build.props`): nullable on, warnings are errors, `AnalysisLevel latest-recommended`. Central package management: add a package's version to `Directory.Packages.props`, then reference it without a version.

## 2. Layout: 4-layer modular monolith

```
backend/
├── CodeAtlas.slnx  Directory.Build.props  Directory.Packages.props  global.json  Dockerfile
├── src/
│   ├── CodeAtlas.Domain/          entities only (no EF, no ASP.NET): Common/AuditableEntity, <Feature>/<Entity>.cs
│   ├── CodeAtlas.Application/     Common/ (Responses, Paging, Files, Context, Persistence) + Features/<Feature>/
│   ├── CodeAtlas.Infrastructure/  Persistence/ (DbContexts, Configurations, Auditing, Migrations), Storage/
│   └── CodeAtlas.Api/             Controllers/, Middleware/, Extensions/, Infrastructure/, Program.cs
└── tests/
    ├── CodeAtlas.UnitTests/        pure logic: paging, rules, parsing, domain behaviour
    └── CodeAtlas.IntegrationTests/ the real API in-process (ApiFactory): contracts, auth, CRUD, audit
```

Dependencies point inward: Api → Application + Infrastructure; Infrastructure → Application; Application → Domain. Application reaches the database only through `IAppDbContext`.

## 3. Conventions (non-negotiable)

- **Keys and audit columns.** Every entity derives from `AuditableEntity` and declares its own surrogate key `<Entity>Id` (int; `long` for high-volume logs), **including join tables** (never composite keys: add a unique index on the FK pair instead). `AuditableEntity` adds `Uid` (public Guid, unique), `IsActive` (soft delete/archive), `CreatedBy`, `CreatedAt`, `UpdatedBy`, `UpdatedAt`, `DeviceName`, `IPAddress`. `DeviceName` and `IPAddress` (and the `logs` schema) are **personal data**: give them a row in the personal data inventory, a retention period and a purge or anonymisation job, and name them in the privacy notice (`docs/ai/legal-compliance.md` §4).
- **Ids in the API.** Expose `Uid`, never the int key.
- **Audit.** `AuditInterceptor` stamps the audit columns from `IRequestContext` (JWT `sub`, User-Agent, connection IP) and writes one `AuditLog` row per change to the `logs` schema after the save. Callers never set audit fields. Add secret or bulky columns to `RedactedProperties`.
- **Table names** = class names (singular), schema `app`; audit trail in schema `logs`.
- **Envelope.** Every response is `{ data, error: { type, message }, meta: { timestamp, requestId, page?, pageSize?, totalCount?, totalPages?, sort?, filters? } }`. Throw `ApiException` (safe message + `ErrorCodes` value) for expected failures; anything else becomes `SYSTEM_ERROR` with the request id, never `ex.Message`.
- **Validation errors** are joined as `field: message | field: message` (`VALIDATION_ERROR`).
- **Lists** derive their query from `PagedQuery` (`page`, `pageSize` ≤ 100, `sort` = `a,-b`, `search`, `isActive`), sort through a `SortMap<T>` whitelist and page in the database with `ToPagedAsync`. Never load a whole table to page in memory.
- **camelCase** for routes (`[controller]` token), query names and JSON.
- **Auth by default.** `ApiControllerBase` carries `[Authorize]`. An anonymous action needs `[AllowAnonymous]` plus a one-line comment saying why (the owner approves each one).
- **Async all the way**: no `.Result` / `.Wait()`; pass `CancellationToken` through.
- **Migrations are additive** (expand, then contract in a later release); never edit an applied migration. See the `ef-migration-guard` skill.
- **Uploads** go through `FileRules.Check` (size, extension, MIME type **and** leading bytes) and `IFileStorage`; never trust the client's file name for the stored path.
- **Secrets** (`Jwt:SigningKey`, `Owner:Password`, connection strings) come from user-secrets locally and environment variables elsewhere, never `appsettings*.json`.

## 4. Run it

```bash
docker compose up -d db                                  # Postgres (tooling-ci pack), or any Postgres 17
cd backend
dotnet user-secrets --project src/CodeAtlas.Api set "Owner:Password" "<12+ characters>"   # optional: else a dev password is printed once
dotnet run --project src/CodeAtlas.Api                     # http://localhost:5000/swagger
dotnet run --project src/CodeAtlas.Api --launch-profile http-sqlite   # no Postgres: SQLite files in App_Data/ (git-ignored)
dotnet run --project src/CodeAtlas.Api -- migrate          # apply migrations + seed, then exit (CI before deploy)
dotnet test --solution CodeAtlas.slnx                       # SQLite in memory; TEST_POSTGRES=<server conn> for Postgres
```

`appsettings.Development.json` points at the compose database (`codeatlas` / `codeatlas` / `codeatlas_dev`, local only) and turns on `MigrateOnStartup` and `SeedOnStartup`. Without a running Postgres the API stops at startup ("Failed to connect to 127.0.0.1:5432") before Swagger is served: use the `http-sqlite` launch profile instead. It keeps Development (Swagger, a per-run signing key, migrate and seed on startup) and stores both databases in `src/CodeAtlas.Api/App_Data/` (`dev-app.db`, `dev-logs.db`); delete them to start fresh. SQLite is created from the model (no migrations), so check schema changes against Postgres in CI. An existing SQLite file is never upgraded: after a schema change (a new migration), delete `dev-app.db` and `dev-logs.db` and restart, or queries fail with "no such column".

**Execution worker (Phase 7b).** Server-side runs need the worker next to the API, on the same database, with a Docker engine: `dotnet run --project src/CodeAtlas.Worker` with the same `Database__Provider` and `ConnectionStrings__App` as the API (for `http-sqlite`: `Data Source=src/CodeAtlas.Api/App_Data/dev-app.db`). It pulls `python:3.13-slim` and `mcr.microsoft.com/dotnet/sdk:10.0` on start (`Execution:Worker:PullImagesOnStart`). Without Docker the worker still claims jobs and fails them with "The worker cannot start containers"; without a worker, runs stay queued and the editor says it is waiting for one. Production: `Dockerfile.worker` on a dedicated host with the Docker socket mounted (D-52).

## 5. Recipe: add a feature (e.g. `Invoice`)

1. **Domain**: `src/CodeAtlas.Domain/Invoices/Invoice.cs` → `public class Invoice : AuditableEntity { public int InvoiceId { get; set; } … }`.
2. **Configuration**: `src/CodeAtlas.Infrastructure/Persistence/Configurations/InvoiceConfigurations.cs` → `HasKey(e => e.InvoiceId)`, lengths, indexes (filtered with `ConfigurationExtensions.ActiveOnly` when a code must be unique among active rows), FKs. Use `HasColumnType("jsonb")` only for genuinely dynamic data, and only when `Database.IsNpgsql()` so SQLite tests still run.
3. **DbSet**: add `DbSet<Invoice> Invoices` to `IAppDbContext` and `AppDbContext`.
4. **Migration**: `dotnet ef migrations add AddInvoices -p src/CodeAtlas.Infrastructure -s src/CodeAtlas.Api -c AppDbContext -o Persistence/Migrations/App` (set `Database__Provider=Postgres` and a dummy `ConnectionStrings__App`). Review the generated SQL before committing.
5. **Application**: `Features/Invoices/` → `InvoiceDtos.cs` (records: `InvoiceDto`, `InvoiceInput` with DataAnnotations, `InvoiceQuery : PagedQuery` with typed filters), `InvoiceService.cs` (list with `SortMap` + `ToPagedAsync`, get by `Uid`, create, update, archive/restore; throws `ApiException.NotFound`/`Conflict`). Register it in `Application/DependencyInjection.cs`. Reference data → an `IDataSeeder`.
6. **Api**: `Controllers/InvoicesController.cs : ApiControllerBase`, route `api/[controller]` → `/api/invoices`; return `Envelope(...)`, `Created(...)`, `Paged(...)`. No business rules here.
7. **Tests**: unit tests for rules; integration tests for the HTTP contract (auth required, envelope, paging/filter, 404/409 paths, audit row written).

## 6. Done checklist for a backend change

- [ ] `dotnet build backend/CodeAtlas.slnx` clean (warnings are errors)
- [ ] `dotnet test --solution backend/CodeAtlas.slnx` green (and on Postgres in CI)
- [ ] `dotnet ef migrations has-pending-model-changes` (both contexts) reports no changes
- [ ] Every new endpoint is `[Authorize]` or has an approved, commented `[AllowAnonymous]`
- [ ] No secrets in `appsettings*.json`; no `ex.Message` returned; lists page in the database
