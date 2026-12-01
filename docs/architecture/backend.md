# CodeAtlas — backend architecture

Builds on `docs/ai/foundation-aspnet.md` (layers, envelope, paging, audit, auth, conventions). This file records what is specific to CodeAtlas.

## 1. Solution

```
backend/
├── src/CodeAtlas.Domain/          Assets/, Classification/, Workspaces/ (Phase 3), Execution/ (Phase 7), Users/, Common/
├── src/CodeAtlas.Application/     Features/<Feature>/ (DTOs, query, service, seeder) + Common/
├── src/CodeAtlas.Infrastructure/  Persistence/ (AppDbContext, Configurations/, Migrations/), Storage/, Execution/ (Phase 7)
├── src/CodeAtlas.Api/             Controllers/ (thin), Middleware/, Extensions/
└── tests/CodeAtlas.UnitTests, CodeAtlas.IntegrationTests
```

Feature folders (Application/Features): `Auth`, `AssetTypes`, `Technologies`, `Categories`, `Assets`, `Dashboard` (Phase 1); `Tags`, `Versions` (snapshots incl. files, docs, examples, dependencies), `Search`, `Seeding` (content seeder, D-17) (Phase 2; favorites and view counts live in `Assets`); `Workspaces` (Phase 3: open-or-create per asset, whole-set draft saves with a revision concurrency token, unaudited session writes, reset; D-20…D-23; template, D-26); `Preview` (Phase 4: preview npm allow-list with seeded defaults, D-28); Phase 5: `Versions/PropertyRules` (property schemas in the snapshot, D-31, D-32) and scratch projects plus promote in `Workspaces` (D-35, D-36); Phase 6: `Versions/VersionDiff` (compare, D-42), restore (D-41) and workspace versions (D-38) share `VersionService.AddNextVersionAsync`; `Execution` (Phase 7); `ImportExport` (Phase 7).

## 2. Rules for features

- A service per feature (`AssetService`) holds the use cases; controllers only bind, call and wrap in the envelope.
- Queries derive from `PagedQuery` and add typed filters (`AssetQuery`: `type`, `category`, `technology`, `visibility`, `tag`); sorting goes through a `SortMap<T>` whitelist; paging happens in the database.
- Reads return DTOs keyed by `Uid`; foreign keys in inputs are `Uid`s resolved by the service (`ApiException.Validation` when unknown or archived).
- Archive = `IsActive = false` (audited as Delete); restore sets it back. Hard deletes only for rows no one references.
- **Anonymous access** (D-09): reads of assets go through `AssetService.ListAsync(query, viewer)`; a viewer without a user id gets only `IsActive && Visibility == Public` rows, and the `isActive`/`visibility` filters are ignored. Classification lists are anonymous (reference data). Every write action is `[Authorize]` (the base controller default).
- Reference data (asset types, technologies) is seeded by `IDataSeeder`s on `migrate`, idempotently (by `Code`).
- Slugs are generated from names (`SlugGenerator`), made unique among active rows by suffixing `-2`, `-3`, ….

## 3. Data access

- EF Core 10, Npgsql; `IAppDbContext` exposes the DbSets to Application. Configurations per feature in `Persistence/Configurations/`.
- Migrations live in `Persistence/Migrations/App` (and `Logs`); additive only (`ef-migration-guard`). Each phase adds its tables in its own migration.
- `jsonb` columns (`AssetProperty.SchemaJson`, `WorkspaceSession.LayoutJson`, …) are configured only when `Database.IsNpgsql()`; on SQLite (tests) they map to `TEXT`.

## 4. Storage of code

Source files are rows (`AssetFile.Content`, `WorkspaceFile.Content`), not blobs: they are small, need diffing and search, and must version atomically with their asset. Imports are stateless (D-43): uploads are read in memory and never stored; binary uploads (images for docs) would go through `IFileStorage` when a feature needs them. Code is data: never compiled, evaluated or executed by the API (D-06).

## 5. Execution (Phase 7)

Built in Phase 7b (D-47…D-49, D-52). `ExecutionJob` rows are the queue: the API (`ExecutionService`) copies the files into the job, enqueues, reads and cancels; it never runs code. The worker (`src/CodeAtlas.Worker`, its own process and image) claims the oldest queued job with a conditional update on `Status = queued` (`JobDispatcher`; works on PostgreSQL and SQLite, so no `SKIP LOCKED`), runs it through `ISandboxRunner` (`DockerRunner`: the docker CLI, one `--rm` container per job, files in as a tar on stdin, isolation flags in D-48), stores `ExecutionResult` and fails jobs a lost worker left running. Runtimes are data (`RuntimeCatalog`: image, fixed script, environment, support files, limits). Real containers are tested only in CI (`worker-containers`).

## 6. Testing

Unit: slug generation, sort maps, archive rules, semver parsing (Phase 2), path validation. Integration (`ApiFactory`, SQLite in memory locally, Postgres in CI): auth, CRUD per feature, anonymous visibility, paging/filter contract, envelope and error codes, audit rows, migrations apply.
