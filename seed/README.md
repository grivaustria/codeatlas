# Seed library

The assets CodeAtlas starts with (FR-LIB-09, decisions D-11 and D-17, risk R-04). Content here is **data**: it is imported as text and never compiled or run by the API.

## Load it

The content seeder runs when `Seed:ContentPath` points at this folder, on startup with `Database:SeedOnStartup` or with the `migrate` command:

```
Seed__ContentPath=../../seed dotnet run --project backend/src/CodeAtlas.Api -- migrate
```

It is idempotent by slug: an asset whose slug already exists (active or archived) is skipped, so a re-run never overwrites your edits. Every seeded asset is **Private** and gets version 1.0.0. Missing categories and tags are created. Invalid content stops the import with the asset's slug in the message. The integration test `SeedTests.The_real_seed_library_is_valid_and_loads_completely` loads this whole folder.

## Format

```
seed/assets/<slug>/
├── asset.json          metadata, examples, dependencies
├── files/…             the source; paths are relative to files/ (e.g. files/src/use-toggle.ts → src/use-toggle.ts)
└── docs/<section>.md   overview, purpose, installation, dependencies, configuration, usage, api, examples,
                        edgeCases, limitations, changelog (at least overview and usage)
```

`asset.json`:

```json
{
  "name": "useToggle",
  "summary": "Boolean state with stable on/off/toggle callbacks.",
  "type": "hook",
  "technology": "typescript",
  "category": "State",
  "tags": ["state", "react"],
  "source": "generic",
  "examples": [{ "title": "Disclosure", "sampleCode": "const [open, { toggle }] = useToggle();", "input": null, "expectedOutput": null }],
  "dependencies": [{ "kind": "npm", "packageName": "react", "versionRange": "^19.0.0" }, { "asset": "other-seed-slug" }]
}
```

- `type`: `component`, `helper`, `hook` or `snippet`. `technology`: a technology code (`react`, `typescript`, `javascript`, `csharp`, `sql`, `css`).
- `source`: `personal:<project>` for code imported from one of the owner's personal projects, `generic` for patterns written from scratch.
- `input` / `expectedOutput`: any JSON value (helper input/output examples).
- The folder name is the slug: lower case, digits and dashes.

## Rules

1. **Personal projects** (`personal:<project>`): the owner's own code may be imported. While importing, generalise names, props and texts; remove imports from the home app (inline or drop them); remove content, names and links that belong to that site.
2. **Generic patterns** (`generic`): written from scratch with neutral names and examples. Nothing is copied from work or employer code, and those folders are not opened.
3. Before committing: read every new asset, then run `npm run check:leaks`.
4. Pages, routes, 3D scenes, site content, backend client wrappers and app-specific glue are not imported.

## Contents (68 assets, all Private)

**personal:personal-react** (4)

| Type | Slug | Name |
|---|---|---|
| component | `bar-chart` | Bar chart (Chart.js) |
| component | `labelled-groups` | Labelled groups |
| component | `page-transition` | Page transition (Framer Motion) |
| component | `simple-timeline` | Simple timeline |

**personal:portfolio-website** (21)

| Type | Slug | Name |
|---|---|---|
| component | `confirm-leave-dialog` | Confirm leave dialog |
| component | `error-pages` | Error pages (404 and crash) |
| component | `image-viewer` | Image viewer |
| component | `passcode-dialog` | Passcode dialog |
| component | `side-panel` | Side panel (drawer) |
| component | `simple-pager` | Pager (previous / next) |
| component | `viewer-toolbar` | Viewer toolbar |
| helper | `array-move` | move (reorder an array item) |
| helper | `date-period-format` | Date and period formatting |
| helper | `detect-webgl` | detectWebgl |
| helper | `ease-in-out-cubic` | easeInOutCubic |
| helper | `format-bytes` | formatBytes and formatDateTime |
| helper | `progress-channel` | createProgressChannel |
| helper | `to-download-name` | toDownloadName |
| hook | `use-debounced` | useDebounced |
| hook | `use-dialog` | useDialog (focus trap) |
| hook | `use-fullscreen` | useFullscreen |
| hook | `use-media-query` | useMediaQuery |
| hook | `use-near-viewport` | useNearViewport |
| hook | `use-scroll-lock` | useScrollLock |
| hook | `use-zoom-steps` | useZoomSteps |

**personal:recipe-book** (10)

| Type | Slug | Name |
|---|---|---|
| component | `route-guards` | Route guards (protected and public-only) |
| component | `search-bar` | Search bar |
| helper | `extract-error-message` | Error message extraction |
| helper | `is-valid-email` | isValidEmail |
| helper | `markdown-list-converters` | Markdown list converters |
| helper | `media-query-breakpoints` | Media query breakpoints |
| helper | `password-strength` | getPasswordStrength |
| helper | `sanitize-filename` | sanitizeFilename |
| hook | `use-toggle` | useToggle |
| hook | `use-viewport` | useViewport |

**generic** (33)

| Type | Slug | Name |
|---|---|---|
| component | `confirm-dialog` | Confirm dialog with async action |
| component | `file-upload-list` | File upload with checks and list |
| component | `form-field` | Form field (label, hint, error) |
| component | `list-toolbar` | List toolbar (search, add, show archived) |
| component | `print-layout` | Print button and printable layout |
| component | `range-pagination` | Range pagination with page size |
| component | `schema-crud-dialogs` | Schema-driven CRUD dialog |
| component | `searchable-picker` | Searchable picker (single and multi) |
| component | `server-data-table` | Server-paged data table |
| component | `state-views` | Loading, empty and error state views |
| component | `status-badge` | Status badge (status map) |
| component | `url-tabs` | Tabs synced to the URL |
| helper | `block-reason` | Block reasons (why is this disabled?) |
| helper | `build-tree` | Tree from a flat list |
| helper | `csv-download` | CSV builder and download |
| helper | `date-input-converters` | Timezone-safe date converters |
| helper | `deep-equal` | Deep equality for dirty checks |
| helper | `file-format-utils` | File type, size and blob helpers |
| helper | `option-builders` | Select option builders |
| helper | `record-form-mapper` | Record ↔ form-state mapper |
| helper | `row-id-getter` | Row id getters for tables |
| helper | `same-option-equality` | Same-option equality for pickers |
| helper | `text-utils` | pluralize, initials and safe number parsing |
| helper | `weekday-range` | Weekday range expansion and labels |
| hook | `use-debounced-value` | useDebouncedValue |
| hook | `use-dialog-state` | useDialogState |
| hook | `use-local-flag` | useLocalFlag |
| hook | `use-permission` | usePermission (can(action)) |
| hook | `use-update-search-params` | useUpdateSearchParams (merge, never wipe) |
| snippet | `api-module-template` | API module 5-file split (template) |
| snippet | `mutation-toast-wrapper` | Mutation wrapper with toast |
| snippet | `paged-query-options` | Paged list query options (TanStack Query) |
| snippet | `picker-query-options` | Picker infinite query options (TanStack Query) |

**Not imported from the seed backlog** (and why): pages and route components (`App`, `Login`, overlays, scenes); 3D objects and scene glue (need the site's scene store); site-content helpers (certifications, sections, journey data); backend client wrappers (Supabase calls, admin queries); config-page parts bound to the site's form specs (`ChangeList`, field controls, media browser/picker, `TechnologyPicker`, field-diff helpers); `CustomCursor`, `SectionNav`, `ResumeMenu`, `PdfViewer`/`PdfThumbnail` (depend on the site's store, API client or pdf.js loader); the `rms` `App`. The generic patterns cover the reusable ideas behind several of them (picker, file upload, CRUD dialog, error mapping).
