---
name: ef-migration-guard
description: Guard every EF Core schema change — new entity, column, index, seed or migration. Enforces additive-only migrations, never editing applied ones, idempotent seeds that never wipe user data or grants, and a read-through of the generated files. Use before scaffolding a migration and before committing one.
---

# EF migration guard

Migration chains break in the same few ways: an edited applied migration, a snapshot that disagrees with the chain, a seed that deletes and reseeds user data. This skill prevents them. Data-model history and rules: `docs/ai/erd/` and the risk register. Server repos only.

Fill in once per repo: DbContext projects `<Project.DbContext>` (and any secondary context), the table naming convention `<PREFIX>_<AREA>_<Plural>`, and any **frozen** migrations or helpers (list them in `CLAUDE.md` §6).

## Before scaffolding

1. **Is a migration really needed?** A new `DbSet`, entity property, `[Table]`, `[MaxLength]`, relationship, index or `HasData` change needs one; a pure query change does not.
2. **Rebase first** on the branch your PR targets. Check no one else's migration for the same table is in flight (open PRs; `git log -- <Project.DbContext>/Migrations`).
3. **Plan additively.** Allowed without sign-off: new tables, nullable columns, columns with defaults, new indexes. **Renames, type changes, drops, making a column required:** a two-step plan (add new → backfill → switch callers → drop later) and the owner's agreement in the spec.

## Scaffold

```powershell
dotnet ef migrations add <PascalCaseDescription> -p <Project.DbContext> [-s <Startup.Project>]
```
One migration per change. Name it for what it does (`AddOwnerIdToInvoices`), not the ticket.

## Read the generated files (always)

Open the new `<timestamp>_<Name>.cs`, its `.Designer.cs` and the diff of `<Context>ModelSnapshot.cs`:
- `Up()` contains **only** your change. Anything else (drops, renames, other tables) means your model and the chain disagree: stop, investigate, do not commit it.
- `Down()` reverses `Up()` exactly.
- The snapshot diff matches `Up()`. **Never hand-edit the snapshot.**
- Column types, lengths and nullability match the entity's attributes. `string` without `[MaxLength]` becomes `nvarchar(max)` / `text`: is that intended?
- New foreign keys: the delete behaviour is deliberate (no surprise cascades onto user data).

## Seeds and data changes

- **Reference data the model owns:** `HasData` in the entity configuration (tracked in the snapshot, idempotent).
- **SQL in a migration:** guarded and idempotent: `IF NOT EXISTS (SELECT 1 FROM … WHERE Code = '…')`, `IF COL_LENGTH(…) IS NULL`, `IF OBJECT_ID(…) IS NULL` (or your database's equivalents). Insert or update by a natural key (`Code`, `Uid`), never by identity values you did not create.
- **Never** `DELETE FROM` a table that holds user data, permissions or grants. **Never** wipe-and-reseed a catalog that users' grants point at.
- No secrets or real personal data in seeds; no passwords, even hashed, for new accounts.
- Values that drive URLs or labels elsewhere (module names, slugs, codes): never rename one in a seed without the matching change and a redirect.

## Never

- Edit, rename, delete or reorder a migration that exists on any shared branch.
- Touch a migration or helper marked frozen in `CLAUDE.md` §6.
- Bump EF Core packages inside a feature change (an upgrade is its own planned change).
- Run `dotnet ef database update` against a shared database. Local only.

## Verify

1. Apply locally on a database **with existing data**, not only an empty one: `dotnet ef database update -p <Project.DbContext>`.
2. Generate the idempotent script the release uses and read your part:
   ```powershell
   dotnet ef migrations script -p <Project.DbContext> -i -o $env:TEMP\migrations.sql
   ```
   Your SQL must be safe to run twice.
3. Roll back once locally to the previous migration, then forward again, to prove `Down()`.
4. Build and run `.\scripts\check-all.ps1`.

## In the PR

State: the migration name; additive or two-step plan; whether it seeds data and how it is guarded; that `Up`/`Down`/snapshot were read; the local apply on existing data and the script check.
