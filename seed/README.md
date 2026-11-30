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
