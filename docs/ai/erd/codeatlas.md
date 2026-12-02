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
| License | LicenseId | PK | int | Legal programme Phase 3 (built: migration `AddLicensing`); read-only reference data, seeded: all-rights-reserved, mit, apache-2.0, gpl-3.0-or-later |
| | Code | UQ (active) | varchar(40) | stable code, e.g. `mit` |
| | SpdxId | | varchar(64) | SPDX id; null for all rights reserved |
| | Name | | varchar(100) | |
| | Summary / Requirements | | varchar(1000) | plain-language guide; the full text governs |
| | FullTextUrl | | varchar(300) | steward's official text; null for all rights reserved |
| | SortOrder | | int | |
| Tag | TagId | PK | int | Phase 2 (built: migration `AddTags`) |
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
| | LicenseId | FK | int | → License, nullable, restrict; legal programme Phase 3; required (with the notice) for `Public`, enforced in `AssetService`; never assigned automatically |
| | CopyrightHolder / CopyrightYear | | varchar(200) / int | nullable; the copyright notice; required for `Public` |
| | CurrentVersionId | FK | int | → AssetVersion, nullable, no action; always the latest version (D-13); set by a direct update on register |
| | ViewCount / LastViewedAt | | int (default 0) / timestamptz | Phase 2; updated directly, not audited (D-12) |
| AssetTag | AssetTagId | PK | int | Phase 2; UQ (AssetId, TagId); hard-deleted when unassigned |
| | AssetId / TagId | FK | int | cascade / restrict |
| AssetFavorite | AssetFavoriteId | PK | int | Phase 2; UQ (AssetId, AppUserId); hard-deleted when unfavorited |
| | AssetId / AppUserId | FK | int | cascade / cascade |
| AssetVersion | AssetVersionId | PK | int | Phase 2; immutable once created; index (AssetId, Major, Minor, Patch) |
| | AssetId | FK | int | → Asset, cascade |
| | Version | UQ (AssetId, Version) | varchar(32) | semver `1.2.3` |
| | Major / Minor / Patch | | int | for ordering |
| | ChangeDescription | | varchar(1000) | required for owner-created versions since Phase 6 (D-40); fixed texts for register, promote and seed |
| | RestoredFromVersionId | FK | int | → AssetVersion, nullable, no action on delete; set by restore (Phase 6, built, D-41); indexed |
| AssetFile | AssetFileId | PK | int | Phase 2; UQ (AssetVersionId, Path) |
| | AssetVersionId | FK | int | cascade |
| | Path | | varchar(260) | `src/data-table.tsx`; validated, no `..` |
| | Language | | varchar(32) | |
| | Content | | text | untrusted code, stored as data; redacted in the audit log (SizeBytes and Sha256 stay) |
| | SizeBytes / Sha256 | | int / char(64) | |
| AssetDocumentation | AssetDocumentationId | PK | int | Phase 2; UQ (AssetVersionId, Section) |
| | Section | | varchar(32) | overview, purpose, installation, dependencies, configuration, usage, api, examples, edgeCases, limitations, changelog (D-14) |
| | Markdown | | text | sanitized when rendered; redacted in the audit log |
| AssetExample | AssetExampleId | PK | int | Phase 2 |
| | AssetVersionId | FK | int | |
| | Title, Description, SampleCode | | varchar(120), varchar(1000), text | `SampleCode` (not `Code`: the audit redaction set is keyed by property name, and `Code` is a classification column) |
| | InputJson / ExpectedOutputJson | | jsonb (text on SQLite) | helper input/output examples, compacted, never evaluated |
| | SortOrder | | int | |
| AssetProperty | AssetPropertyId | PK | int | Phase 5 (built, D-31); UQ (AssetVersionId, Name); cascade from the version; part of the snapshot, never updated |
| | Name, Label | | varchar(64) | |
| | Kind | | varchar(16) | string, number, boolean, select, multiselect, color, object, array (D-32) |
| | SchemaJson | | jsonb (text on SQLite) | only the kind's keys: maxLength/multiline, min/max/step, options, itemKind; null when none |
| | DefaultValueJson | | jsonb (text on SQLite) | must fit the kind and schema; null = none |
| | IsRequired / SortOrder | | bool / int | |
| AssetDependency | AssetDependencyId | PK | int | Phase 2; index (AssetVersionId) |
| | AssetVersionId | FK | int | |
| | Kind | | varchar(16) | npm, nuget, asset |
| | PackageName / VersionRange | | varchar(214) / varchar(64) | npm/nuget |
| | DependsOnAssetId | FK | int | → Asset, nullable (Kind = asset) |

## Editor and execution

| Table | Column | Key | Type | Note |
|---|---|---|---|---|
| EditorWorkspace | EditorWorkspaceId | PK | int | Phase 3 (built); one active asset workspace per asset: filtered UQ (AssetId) where AssetId is not null and IsActive (D-20) |
| | Name | | varchar(120) | |
| | Kind | | varchar(16) | asset, scratch (Phase 5, D-35: no AssetId); promote turns a scratch row into the new asset's workspace (D-36) |
| | AssetId / BaseVersionId | FK | int | nullable; AssetId cascade, BaseVersionId no action; the version the drafts were copied from |
| | Template | | varchar(32) | react-ts, vanilla-ts, static (D-26); nullable = inferred from the files; set by `PUT /workspaces/{uid}/template` |
| | SettingsJson | | jsonb | editor settings (D-22); text on SQLite; written without audit with the session (D-21) |
| | Revision | | int | default 0; concurrency token, bumped on each draft save; stale save = 409 (D-20) |
| WorkspaceFile | WorkspaceFileId | PK | int | UQ (EditorWorkspaceId, Path); cascade; hard-deleted when removed from the drafts |
| | Path, Language, Content, SortOrder | | varchar(260), varchar(32), text, int | Content redacted in the audit log |
| | SizeBytes / Sha256 | | int / char(64) | |
| WorkspaceFolder | WorkspaceFolderId | PK | int | Phase 3 (D-23); UQ (EditorWorkspaceId, Path); empty folders only |
| | Path | | varchar(260) | |
| WorkspaceSession | WorkspaceSessionId | PK | int | UQ (EditorWorkspaceId, AppUserId); AppUserId cascade |
| | OpenTabsJson / LayoutJson | | jsonb | restored on reopen; updates skip the audit trail (D-21) |
| | ActiveFilePath, LastOpenedAt | | varchar(260), timestamp | |
| ExecutionJob | ExecutionJobId | PK | bigint | Phase 7b (built, D-47); the queue: index (Status, QueuedAt) for the worker, index (CreatedBy, Status) for the per-user limit (3 active) |
| | EditorWorkspaceId / AssetVersionId | FK | int | one of them; both cascade |
| | Runtime | | varchar(32) | dotnet, python, sql (D-49) |
| | Status | | varchar(16) | queued, running, succeeded, failed, timed-out, cancelled; claimed by a conditional update on `queued` |
| | FilesJson | | text | the files copied in at enqueue (`[{ path, content }]`), redacted in the audit log |
| | EntryPath | | varchar(260) | python / sql entry file; null for dotnet |
| | TimeoutMs / MemoryLimitMb / CpuLimit | | int / int / numeric(4,2) | from the runtime's limits (D-48) |
| | QueuedAt / StartedAt / FinishedAt | | timestamp | |
| | WorkerName / CancelRequested | | varchar(120) / bool | the claiming worker; Cancel on a running job |
| ExecutionResult | ExecutionResultId | PK | bigint | UQ (ExecutionJobId), cascade |
| | ExitCode, DurationMs | | int (nullable), int | ExitCode null when no process ran |
| | Stdout / Stderr | | text | capped at 1 MB each; `StdoutTruncated` / `StderrTruncated` bool; redacted in the audit log |
| | TestsJson | | jsonb | reserved for test runners (not produced yet) |

## Preview (Phase 4)

| Table | Column | Key | Type | Note |
|---|---|---|---|---|
| PreviewDependency | PreviewDependencyId | PK | int | Phase 4 (built, D-28); UQ (Template, PackageName) among active rows; seeded defaults |
| | Template | | varchar(16) | react-ts, vanilla-ts (static previews have no packages) |
| | PackageName | | varchar(214) | npm name rules (`PackageRules`) |
| | VersionRange | | varchar(64) | e.g. `^2.1.0` |

## Links

AppUser 1—* RefreshToken · AssetType 1—* Asset · Category 1—* Asset · Category 1—* Category (parent) · Technology 1—* Asset · License 1—* Asset · Asset 1—* AssetVersion · Asset 1—1 AssetVersion (current) · AssetVersion 1—* AssetFile / AssetDocumentation / AssetExample / AssetProperty / AssetDependency · Asset *—* Tag (AssetTag) · Asset *—* AppUser (AssetFavorite) · EditorWorkspace 1—* WorkspaceFile · EditorWorkspace 1—* WorkspaceFolder · EditorWorkspace 1—* WorkspaceSession · Asset 1—0..1 EditorWorkspace (active) · EditorWorkspace 1—* ExecutionJob · ExecutionJob 1—1 ExecutionResult · every table *—1 AppUser (CreatedBy, UpdatedBy).
