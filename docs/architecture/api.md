# CodeAtlas — API endpoint specification

Base path `/api`. camelCase routes, query names and JSON. Every response is the envelope `{ data, error: { type, message }, meta: { timestamp, requestId, page?, pageSize?, totalCount?, totalPages?, sort?, filters? } }`. Ids in URLs and bodies are `Uid`s. Swagger: `/swagger` (Development, or `Swagger:Enabled`).

**Auth column:** `anon` = anonymous allowed (approved, reason given); `owner` = owner JWT required. **Lists** accept `page`, `pageSize` (≤100), `sort` (`a,-b`, whitelisted), `search`, `isActive` (owner only) plus the filters shown.

**Error types:** `VALIDATION_ERROR` 400 · `INVALID_SORT` 400 · `UNAUTHORIZED` 401 · `FORBIDDEN` 403 · `NOT_FOUND` 404 · `CONFLICT` / `IN_USE` 409 · `FILE_TOO_LARGE` / `REQUEST_TOO_LARGE` 413 · `UNSUPPORTED_FILE_TYPE` 415 · `TOO_MANY_REQUESTS` 429 · `SYSTEM_ERROR` 500.

## Phase 1

| Method | Path | Auth | Body / query | Returns |
|---|---|---|---|---|
| GET | `/health` | anon (uptime checks) | | `{ status, version }` |
| POST | `/auth/login` | anon (obtains a token; rate limited) | `{ userName, password }` | `TokenPair` |
| POST | `/auth/refresh` | anon (needs a valid refresh token) | `{ refreshToken }` | `TokenPair` (rotated) |
| POST | `/auth/logout` | anon (needs a refresh token) | `{ refreshToken }` | `true` |
| GET | `/auth/me` | owner | | `{ uid, userName, email, lastLoginAt }` |
| GET | `/assetTypes` | anon (reference data) | list query | `AssetType[]` `{ uid, code, name, description, icon, sortOrder, isActive }` |
| GET | `/assetTypes/{uid}` | anon | | `AssetType` |
| POST | `/assetTypes` | owner | `{ code, name, description?, icon?, sortOrder }` | 201 `AssetType` |
| PUT | `/assetTypes/{uid}` | owner | same | `AssetType` |
| POST | `/assetTypes/{uid}/archive` · `/restore` | owner | | `AssetType`; archive → 409 `IN_USE` while active assets use it |
| GET/POST/PUT | `/technologies…` | as asset types | `{ code, name, language, sortOrder }` | `Technology` |
| POST | `/technologies/{uid}/archive` · `/restore` | owner | | 409 `IN_USE` while used |
| GET | `/licenses` | anon | | `License` list (read-only reference data; legal programme Phase 3) |
| GET | `/categories` | anon | list query + `parent` (uid or `root`) | `Category[]` `{ uid, name, slug, description, parentUid, parentName, sortOrder, assetCount, isActive }` |
| GET | `/categories/{uid}` | anon | | `Category` |
| POST / PUT | `/categories`, `/categories/{uid}` | owner | `{ name, description?, parentUid?, sortOrder }` | `Category`; a parent cannot be itself or a descendant (400) |
| POST | `/categories/{uid}/archive` · `/restore` | owner | | archive → 409 `IN_USE` while it has active children or assets |
| GET | `/assets` | anon (Public only) / owner | list query + `type` (code), `category` (uid), `technology` (code), `visibility` (owner), `tag` (slugs, comma-separated, all must match; Phase 2), `hasDocs` (Phase 2); `search` also matches tag names | `AssetSummary[]` `{ uid, slug, name, summary, visibility, type{code,name}, category{uid,name}?, technology{code,name}?, createdAt, updatedAt, isActive, tags[{slug,name}], currentVersion, viewCount, isFavorite }` (last four: Phase 2) |
| GET | `/assets/{slugOrUid}` | anon (Public only) / owner | | `AssetDetail` (summary + audit info for owner) |
| POST | `/assets` | owner | `{ name, summary, typeCode, categoryUid?, technologyCode?, visibility }` | 201 `AssetDetail` |
| PUT | `/assets/{uid}` | owner | same | `AssetDetail` |
| POST | `/assets/{uid}/archive` · `/restore` | owner | | `AssetDetail` |
| GET | `/dashboard/summary` | anon (Public counts) / owner (all) | | `{ totalAssets, byType[{code,name,count}], byTechnology[{code,name,count}], recentlyAdded[AssetSummary×5], recentlyModified[AssetSummary×5] }` |

## Phase 2

| Method | Path | Auth | Body / query | Returns |
|---|---|---|---|---|
| GET | `/tags` | anon (filters on public pages; visitors only get tags used by active Public assets, D-16) / owner | list query | `Tag[]` `{ uid, name, slug, assetCount, isActive }` (`assetCount`: Public assets only for visitors) |
| GET | `/tags/{uid}` | anon (same rule) / owner | | `Tag` |
| POST / PUT | `/tags`, `/tags/{uid}` | owner | `{ name }` (at most 50); rename re-slugs | 201 / 200 `Tag` |
| POST | `/tags/{uid}/archive` · `/restore` | owner | | `Tag`; archived tags are hidden from assets and cannot be assigned; assignments are kept |
| PUT | `/assets/{uid}/tags` | owner | `{ tagUids[] }` (at most 20 active tags) | `AssetDetail`; replaces the active tags |
| GET | `/assets/{uid}/versions` | anon (Public assets) / owner | `page`, `pageSize` | `VersionSummary[]` `{ version, changeDescription, createdAt, fileCount, isCurrent }`, newest first |
| GET | `/assets/{uid}/versions/{version}` | anon (Public assets) / owner | `version` = `1.2.3` or `current` | `VersionDetail` `{ version, changeDescription, createdAt, isCurrent, files[{path,language,content,sizeBytes,sha256}], docs[{section,markdown}], examples[{title,description,sampleCode,inputJson,expectedOutputJson}], dependencies[{kind,packageName,versionRange,asset{uid,slug,name}?}] }`; visitors never see dependencies on assets they cannot read |
| POST | `/assets/{uid}/versions` | owner | `{ bump: patch/minor/major, changeDescription?, baseVersion, files[{path,language?,content}], docs[{section,markdown}], examples[...], dependencies[{kind,packageName?,versionRange?,dependsOnAssetUid?}] }` (full snapshot, D-13) | 201 `VersionDetail`; 400 `VALIDATION_ERROR` (paths, sizes, JSON, package names, "Nothing changed"); 409 `CONFLICT` when `baseVersion` is not the current version |
| PUT / DELETE | `/assets/{uid}/favorite` | owner | | `AssetDetail` (idempotent) |
| POST | `/assets/{uid}/view` | anon (visitors' visits count; Public assets only; rate limited per IP, `Session` policy) / owner | | new `viewCount` (D-12: no audit row, `updatedAt` unchanged) |
| GET | `/search` | anon (Public assets only) / owner | `q` (2+ characters) | `SearchHit[]` `{ asset: AssetSummary, matchedIn: name/summary/tag/docs }`, at most 20 active assets |
| GET | `/dashboard/summary` | as Phase 1 | | adds `favorites[AssetSummary x5]` (owner; empty for visitors) and `frequentlyAccessed[AssetSummary x5]` |

Registering an asset (`POST /assets`) now also creates version 1.0.0 ("Registered", empty).

**Limits per version:** 50 files of at most 256 KB, docs at most 128 KB per section, 30 examples (code and JSON at most 64 KB each), 50 dependencies; the whole request stays under the 1 MB body limit. Paths: relative, `[A-Za-z0-9._@-/]`, no `.`/`..`/empty segments, no drive letters, at most 260 characters, unique ignoring case.

## Phase 3

Owner only (sign-in required): drafts are never public. Saving a workspace never creates a version (D-20); versions from a workspace arrive in Phase 6.

| Method | Path | Auth | Body / query | Returns |
|---|---|---|---|---|
| POST | `/assets/{uid}/workspace` | owner | | `Workspace` `{ uid, name, kind, assetUid, assetSlug, baseVersion, currentVersion, revision, files[{path,language,content,sizeBytes,sha256}], folders[], settings?, session?{openTabs[],activeFilePath,layout,lastOpenedAt} }`; opens the asset's workspace, creating it from the current version on first use (idempotent) |
| GET | `/workspaces/{uid}` | owner | | `Workspace` |
| PUT | `/workspaces/{uid}/files` | owner | `{ revision, files[{path,content,language?}], folders[] }` (the whole draft set) | `Workspace`; 400 `VALIDATION_ERROR` (paths, sizes, a path both file and folder, limits); 409 `CONFLICT` when `revision` is stale; an unchanged set is a no-op (same revision) |
| PUT | `/workspaces/{uid}/session` | owner | `{ openTabs[], activeFilePath?, layout?, settings? }` (`layout`, `settings`: JSON objects up to 8 KB) | `WorkspaceSession`; tabs of unknown files are dropped; no audit row (D-21); `settings` unchanged when omitted |
| POST | `/workspaces/{uid}/reset` | owner | | `Workspace`; drafts replaced by the current version's files, `baseVersion` moves to it |

**Limits per workspace:** the version file limits (50 files, 256 KB each, same path rules), 100 empty folders, 30 open tabs. `currentVersion` newer than `baseVersion` means a version was saved after the drafts were copied; the editor offers Reset.

## Phase 4

| Method | Path | Auth | Body / query | Returns |
|---|---|---|---|---|
| GET | `/preview-dependencies` | anon (active entries: public previews need them) / owner (also archived) | `template?` (`react-ts`, `vanilla-ts`) | `PreviewDependency[]` `{ uid, template, packageName, versionRange, isActive }`, by template then name |
| POST / PUT | `/preview-dependencies`, `/preview-dependencies/{uid}` | owner | `{ template, packageName, versionRange }` | 201 / 200 `PreviewDependency`; 400 `VALIDATION_ERROR` (template, npm name, range); 409 `CONFLICT` when the package is already active on that template |
| POST | `/preview-dependencies/{uid}/archive` · `/restore` | owner | | `PreviewDependency`; archived entries are never given to previews |
| PUT | `/workspaces/{uid}/template` | owner | `{ template: react-ts / vanilla-ts / static / null }` | `Workspace` (now with `template`); null = inferred from the files; Reset keeps it |

Previews themselves call no API: the browser hands the files to the bundler's frame (D-25, D-30).

## Phase 5

| Method | Path | Auth | Body / query | Returns |
|---|---|---|---|---|
| POST | `/assets/{uid}/versions` (extended) | owner | `properties?: [{ name, label?, kind, schema?, defaultValue?, isRequired }]` in the snapshot (D-31, D-32) | `VersionDetail` with `properties`; 400 `VALIDATION_ERROR` naming `Properties[i].Name/Kind/Schema/DefaultValue`; a schema change alone is a new version |
| GET | `/assets/{uid}/versions/{version}` (extended) | anon (Public) / owner | | `properties: [{ name, label, kind, schema, defaultValue, isRequired }]` in saved order; schema and default are JSON values |
| GET | `/workspaces` | owner | `archived?` (bool) | `ScratchSummary[]` `{ uid, name, template, fileCount, updatedAt, isActive }`, most recently changed first (at most 200) |
| POST | `/workspaces` | owner | `{ name, template?, files?, folders? }` | 201 `Workspace` (kind `scratch`); files follow the snapshot rules |
| PUT | `/workspaces/{uid}/name` | owner | `{ name }` | `Workspace`; scratch only (404 otherwise) |
| POST | `/workspaces/{uid}/archive` · `/restore` | owner | | `ScratchSummary`; scratch only |
| POST | `/workspaces/{uid}/promote` | owner | `{ revision, asset: AssetInput }` | 201 `Asset` at version 1.0.0 with the saved files; the workspace becomes that asset's workspace (D-36); 409 stale revision; 400 not scratch, no files, invalid asset fields |
| POST | `/workspaces/{uid}/reset` (changed) | owner | | 400 for scratch projects (no version to reset to) |

The planned `GET/PUT /assets/{uid}/versions/{version}/properties` was replaced by properties inside the version snapshot (D-31): versions stay immutable.

## Phase 6

| Method | Path | Auth | Body / query | Returns |
|---|---|---|---|---|
| POST | `/assets/{uid}/versions` (changed) | owner | `changeDescription` now required, 1–1000 characters (D-40) | 400 `VALIDATION_ERROR` naming `ChangeDescription` when blank |
| POST | `/assets/{uid}/versions/{version}/restore` | owner | `{ bump, changeDescription }` | 201 `VersionDetail` with `restoredFrom`; the old version's full snapshot as the new current version (D-41); 400 when identical to the current one; 404 unknown version |
| GET | `/assets/{uid}/versions/compare` | anon (Public) / owner | `from`, `to` (semver or `current`, different) | `[{ path, kind: file / doc / properties, status: added / removed / modified / unchanged, fromText, toText }]`: files by path, then `docs/<section>.md`, then `properties.json` (D-42); 400 same version; 404 unknown version or hidden asset |
| POST | `/workspaces/{uid}/versions` | owner | `{ revision, bump, changeDescription }` | 201 `VersionDetail`: the saved drafts plus the base version's docs, examples, dependencies and properties (D-38); 409 stale revision or a newer current version (Reset first); 400 unchanged, scratch workspace or no description |
| GET | `/assets/{uid}/versions`, `/assets/{uid}/versions/{version}` (extended) | anon (Public) / owner | | items and details carry `restoredFrom` (a version or null) |

## Phase 7a — Import and export

| Method | Path | Auth | Body / query | Returns |
|---|---|---|---|---|
| POST | `/imports/preview` | owner | multipart `files` (one ZIP, one `codeatlas.json`, or up to 50 source files; 10 MB) | `{ candidates: [{ index, fingerprint, name, summary, typeCode, technologyCode, categoryUid, categoryName, visibility, tags, suggestedSlug, slugTaken, files: [{ path, language, sizeBytes }], docSections, exampleCount, dependencyCount, propertyCount, warnings, errors }], warnings }`; writes nothing (D-43); 400 rejected archive (D-45); 413 `REQUEST_TOO_LARGE` / `FILE_TOO_LARGE` |
| POST | `/imports` | owner | multipart `files` (the same upload) + `choices` = JSON `{ items: [{ index, fingerprint, name, summary, typeCode, technologyCode, categoryUid, visibility }] }` | 201 `{ assets: [{ uid, slug, name, version }] }`, each at 1.0.0 "Imported", all or none; 409 the upload differs from the preview (fingerprint); 400 invalid choice or candidate with errors |
| GET | `/assets/{uid}/versions/{version}/export` | anon (Public) / owner | `part=all` (default) or `docs` | `application/zip`: `codeatlas.json` + `files/…` + `docs/<section>.md` (D-46), or the docs only; 404 hidden asset or unknown version |
| GET | `/workspaces/{uid}/export` | owner | | `application/zip` of the saved files (unsaved drafts are not included) |
| POST | `/exports/assets` | owner | `{ uids: [1..100] }` | `application/zip`, one `<slug>/` folder per asset's current version |

Manifest `codeatlas.json`: `{ format: "codeatlas-asset", formatVersion: 1, name, summary, type, technology, category, visibility, tags[], version, dependencies[{ kind, packageName, versionRange, assetSlug }], properties[], examples[], docs[]?, files[]? }`. Asset dependencies travel by slug and are dropped with a warning when the slug does not exist in the importing library. Downloads use `apiDownload` (`src/api/client.ts`, D-51).

## Phase 7b — Server-side runs

| Method | Path | Auth | Body / query | Returns |
|---|---|---|---|---|
| POST | `/workspaces/{uid}/runs` | owner | | 201 `Run` (queued): the workspace's **saved** files; 400 nothing runnable (C#, Python or SQL, one language, no web files; several `.py`/`.sql` need `main.py`/`main.sql`); 429 `TOO_MANY_REQUESTS` with 3 active runs |
| POST | `/assets/{uid}/versions/{version}/runs` | owner | `version` = semver or `current` | 201 `Run`; 404 unknown version |
| GET | `/runs/{uid}` | owner (own runs) | | `Run`: `{ uid, runtime, status: queued / running / succeeded / failed / timed-out / cancelled, entryPath, timeoutMs, queuedAt, startedAt, finishedAt, cancelRequested, result: { exitCode, durationMs, stdout, stderr, stdoutTruncated, stderrTruncated } \| null }`; poll while queued or running |
| POST | `/runs/{uid}/cancel` | owner | | `Run`: a queued run is cancelled at once; a running one gets `cancelRequested` and the worker stops it within a second |

## Phase 7c — npm package

| Method | Path | Auth | Body / query | Returns |
|---|---|---|---|---|
| GET | `/assets/{uid}/versions/{version}/npm-package` | anon (Public) / owner | `version` = semver or `current` | `application/gzip` `codeatlas-<slug>-<version>.tgz`: `package/package.json` (`@codeatlas/<slug>`, `"private": true`, entry, peers, dependencies), the TypeScript source (no `preview.tsx`, no tests), `package/README.md`; deterministic bytes (D-50); 400 when the asset is not a component, hook or helper on React or TypeScript, has no `.ts`/`.tsx` source, or has several files and no `index.ts`; 404 hidden asset or unknown version |

## Later phases (planned contract)

| Phase | Endpoints |
|---|---|
