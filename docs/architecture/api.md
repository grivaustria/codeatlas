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
| GET | `/categories` | anon | list query + `parent` (uid or `root`) | `Category[]` `{ uid, name, slug, description, parentUid, parentName, sortOrder, assetCount, isActive }` |
| GET | `/categories/{uid}` | anon | | `Category` |
| POST / PUT | `/categories`, `/categories/{uid}` | owner | `{ name, description?, parentUid?, sortOrder }` | `Category`; a parent cannot be itself or a descendant (400) |
| POST | `/categories/{uid}/archive` · `/restore` | owner | | archive → 409 `IN_USE` while it has active children or assets |
| GET | `/assets` | anon (Public only) / owner | list query + `type` (code), `category` (uid), `technology` (code), `visibility` (owner) | `AssetSummary[]` `{ uid, slug, name, summary, visibility, type{code,name}, category{uid,name}?, technology{code,name}?, createdAt, updatedAt, isActive }` |
| GET | `/assets/{slugOrUid}` | anon (Public only) / owner | | `AssetDetail` (summary + audit info for owner) |
| POST | `/assets` | owner | `{ name, summary, typeCode, categoryUid?, technologyCode?, visibility }` | 201 `AssetDetail` |
| PUT | `/assets/{uid}` | owner | same | `AssetDetail` |
| POST | `/assets/{uid}/archive` · `/restore` | owner | | `AssetDetail` |
| GET | `/dashboard/summary` | anon (Public counts) / owner (all) | | `{ totalAssets, byType[{code,name,count}], byTechnology[{code,name,count}], recentlyAdded[AssetSummary×5], recentlyModified[AssetSummary×5] }` |

## Later phases (planned contract)

| Phase | Endpoints |
|---|---|
| 2 | `/tags` CRUD; `/assets/{uid}/tags` (PUT set); `/assets/{uid}/versions` (GET list, POST create); `/assets/{uid}/versions/{version}` (GET with files, docs, examples, dependencies); `/assets/{uid}/favorite` (PUT/DELETE); `/dashboard/summary` adds `favorites`, `frequentlyAccessed`; `/search?q=` (Ctrl+K across names, summaries, tags, docs) |
| 3 | `/workspaces` (GET list, POST create from asset version or template); `/workspaces/{uid}` (GET with files); `/workspaces/{uid}/files` (PUT batch save: upserts, renames, deletes); `/workspaces/{uid}/session` (GET/PUT open tabs, layout) |
| 5 | `/assets/{uid}/versions/{version}/properties` (GET/PUT schema); `/workspaces/{uid}/promote` (scratch → asset) |
| 6 | `/assets/{uid}/versions/compare?from=&to=` (file diff); `/assets/{uid}/versions/{version}/restore` (creates a new version) |
| 7 | `/execution/jobs` (POST enqueue), `/execution/jobs/{uid}` (GET status + result); `/import/files`, `/import/zip`, `/import/json` (multipart, validated); `/export/assets/{uid}`, `/export/collections` (ZIP/JSON) |
