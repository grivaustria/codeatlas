# CodeAtlas ERD

Design intent for the whole schema (all phases). The server code wins where they differ. Conventions:

- **Every table** has its own surrogate key `<Table>Id` (int; `long` for `AuditLog`, `ExecutionJob`, `ExecutionResult`), **join tables included**: no composite keys; the FK pair gets a unique index instead.
- **Every table** also has the audit columns (from `AuditableEntity`): `Uid` (uuid, UQ, the id the API exposes), `IsActive` (bool, soft delete/archive), `CreatedBy` (FK → AppUser, nullable), `CreatedAt`, `UpdatedBy` (FK → AppUser, nullable), `UpdatedAt`, `DeviceName` (≤256), `IPAddress` (≤45). They are not repeated below.
- Schemas: `app` (everything below) and `logs` (`AuditLog`). Table name = class name.
- `jsonb` only where the shape is genuinely dynamic (D-07). Unique codes/slugs are unique **among active rows** (filtered index `"IsActive" = TRUE`).
- **Phase** = when the table is created (additive migrations only).

## Identity and audit (foundation, Phase 1)

| Table | Column | Key | Type | Note |
|---|---|---|---|---|
| AppUser | AppUserId | PK | int | |
| | UserName | UQ | varchar(64) | |
| | Email | | varchar(256) | |
| | PasswordHash | | varchar(512) | never audited (redacted) |
| | LastLoginAt | | timestamptz | nullable |
| RefreshToken | RefreshTokenId | PK | int | not audited (rotates) |
| | AppUserId | FK | int | → AppUser, cascade |
| | TokenHash | UQ | varchar(64) | SHA-256 hex of the token |
| | ExpiresAt / RevokedAt | | timestamptz | RevokedAt nullable |
| logs.AuditLog | AuditLogId | PK | bigint | |
| | EntityName, EntityUid, Action | | | index (EntityName, EntityUid) |
| | OldData / NewData / ChangedData | | text (JSON) | redacted columns show `***` |

## Classification (Phase 1, Tag Phase 2)

| Table | Column | Key | Type | Note |
|---|---|---|---|---|
| AssetType | AssetTypeId | PK | int | seeded: component, helper, hook, snippet |
| | Code | UQ (active) | varchar(32) | stable code used by routes and filters |
| | Name | | varchar(64) | |
| | Description | | varchar(500) | nullable |
| | Icon | | varchar(64) | lucide icon name, nullable |
| | SortOrder | | int | |
| Technology | TechnologyId | PK | int | seeded: react, typescript, javascript, csharp, sql, css |
| | Code | UQ (active) | varchar(32) | |
| | Name | | varchar(64) | |
| | Language | | varchar(32) | Monaco language id, e.g. `typescript` |
| | SortOrder | | int | |
| Category | CategoryId | PK | int | |
| | ParentCategoryId | FK | int | → Category, nullable, no cascade |
| | Name | | varchar(80) | |
| | Slug | UQ (active) | varchar(80) | |
| | Description | | varchar(500) | nullable |
| | SortOrder | | int | |
| Tag | TagId | PK | int | Phase 2 |
| | Name | | varchar(50) | |
| | Slug | UQ (active) | varchar(50) | |

## Assets and versions

| Table | Column | Key | Type | Note |
|---|---|---|---|---|
| Asset | AssetId | PK | int | Phase 1 |
| | AssetTypeId | FK | int | → AssetType, required, restrict |
| | CategoryId | FK | int | → Category, nullable, set null |
| | TechnologyId | FK | int | → Technology, nullable, restrict |
| | Name | | varchar(120) | |
| | Slug | UQ (active) | varchar(140) | generated from Name, unique |
| | Summary | | varchar(500) | |
| | Visibility | | varchar(16) | `Private` \| `Public` |
| | CurrentVersionId | FK | int | → AssetVersion, nullable (Phase 2) |
| | ViewCount / LastViewedAt | | int / timestamptz | Phase 2 |
| AssetTag | AssetTagId | PK | int | Phase 2; UQ (AssetId, TagId) |
| | AssetId / TagId | FK | int | cascade / restrict |
| AssetFavorite | AssetFavoriteId | PK | int | Phase 2; UQ (AssetId, AppUserId) |
| | AssetId / AppUserId | FK | int | |
| AssetVersion | AssetVersionId | PK | int | Phase 2; immutable once created |
| | AssetId | FK | int | → Asset, cascade |
| | Version | UQ (AssetId, Version) | varchar(32) | semver `1.2.3` |
| | Major / Minor / Patch | | int | for ordering |
| | ChangeDescription | | varchar(1000) | |
| | RestoredFromVersionId | FK | int | → AssetVersion, nullable (Phase 6) |
| AssetFile | AssetFileId | PK | int | Phase 2; UQ (AssetVersionId, Path) |
| | AssetVersionId | FK | int | cascade |
| | Path | | varchar(260) | `src/data-table.tsx`; validated, no `..` |
| | Language | | varchar(32) | |
| | Content | | text | untrusted code, stored as data |
| | SizeBytes / Sha256 | | int / char(64) | |
| AssetDocumentation | AssetDocumentationId | PK | int | Phase 2; UQ (AssetVersionId, Section) |
| | Section | | varchar(32) | overview, purpose, installation, dependencies, configuration, usage, examples, limitations, changelog |
| | Markdown | | text | sanitized when rendered |
| AssetExample | AssetExampleId | PK | int | Phase 2 |
| | AssetVersionId | FK | int | |
| | Title, Description, Code | | | |
| | InputJson / ExpectedOutputJson | | jsonb | helper input/output examples |
| | SortOrder | | int | |
| AssetProperty | AssetPropertyId | PK | int | Phase 5; UQ (AssetVersionId, Name) |
| | Name, Label | | varchar(64) | |
| | Kind | | varchar(16) | string, number, boolean, select, multiselect, color, object, array |
| | SchemaJson | | jsonb | options, min/max, item schema, … |
| | DefaultValueJson | | jsonb | |
| | IsRequired / SortOrder | | bool / int | |
| AssetDependency | AssetDependencyId | PK | int | Phase 2 |
| | AssetVersionId | FK | int | |
| | Kind | | varchar(16) | npm, nuget, asset |
| | PackageName / VersionRange | | varchar(214) / varchar(64) | npm/nuget |
| | DependsOnAssetId | FK | int | → Asset, nullable (Kind = asset) |

## Editor and execution

| Table | Column | Key | Type | Note |
|---|---|---|---|---|
| EditorWorkspace | EditorWorkspaceId | PK | int | Phase 3 |
| | Name | | varchar(120) | |
| | Kind | | varchar(16) | scratch, asset |
| | AssetId / BaseVersionId | FK | int | nullable; working copy of a version |
| | Template | | varchar(32) | react-ts, vanilla, node, … |
| | SettingsJson | | jsonb | editor settings, preview config |
| WorkspaceFile | WorkspaceFileId | PK | int | UQ (EditorWorkspaceId, Path) |
| | Path, Language, Content, SortOrder | | | |
| WorkspaceSession | WorkspaceSessionId | PK | int | UQ (EditorWorkspaceId, AppUserId) |
| | OpenTabsJson / LayoutJson | | jsonb | restored on reopen |
| | ActiveFilePath, LastOpenedAt | | | |
| ExecutionJob | ExecutionJobId | PK | bigint | Phase 7 |
| | EditorWorkspaceId / AssetVersionId | FK | int | one of them |
| | Runtime | | varchar(32) | dotnet, python, sql, node |
| | Status | | varchar(16) | queued, running, succeeded, failed, timed-out, cancelled |
| | TimeoutMs / MemoryLimitMb / CpuLimit | | int / int / numeric | |
| | QueuedAt / StartedAt / FinishedAt | | timestamptz | index (Status, QueuedAt) |
| ExecutionResult | ExecutionResultId | PK | bigint | UQ (ExecutionJobId) |
| | ExitCode, DurationMs | | int | |
| | Stdout / Stderr | | text | truncated to 1 MB |
| | TestsJson | | jsonb | test results |

## Links

AppUser 1—* RefreshToken · AssetType 1—* Asset · Category 1—* Asset · Category 1—* Category (parent) · Technology 1—* Asset · Asset 1—* AssetVersion · Asset 1—1 AssetVersion (current) · AssetVersion 1—* AssetFile / AssetDocumentation / AssetExample / AssetProperty / AssetDependency · Asset *—* Tag (AssetTag) · Asset *—* AppUser (AssetFavorite) · EditorWorkspace 1—* WorkspaceFile · EditorWorkspace 1—* WorkspaceSession · EditorWorkspace 1—* ExecutionJob · ExecutionJob 1—1 ExecutionResult · every table *—1 AppUser (CreatedBy, UpdatedBy).
