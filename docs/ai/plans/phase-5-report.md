# Phase 5 — Configuration playground: report

> **Status:** Done (pending owner review) · **Date:** 2026-12-01 · **Owner:** repo owner · Branch `feature/phase-5-playground` (local, not pushed)

## Implemented functionality

- **Property schemas (FR-RUN-01 "configurable props", D-31, D-32):**
  - A version can carry up to 40 properties of 8 kinds: text, number, yes/no, select, multi-select, colour, object (JSON) and array (JSON).
  - Kinds take their options: max length and multi-line, min/max/step, choices, item kind. Each property has an optional default and a Required flag.
  - Properties are part of the version snapshot, so changing them saves a new version and old versions never change. The owner edits them in **Edit content → Properties**: add, edit, reorder, remove.
  - The server checks names (JavaScript identifiers, not `key`/`ref`, unique), kinds, options and defaults. The form checks the same rules before saving.
- **Live controls (exit criterion "changing a control re-renders the preview", D-33):**
  - The asset **Preview** tab shows a configuration panel beside the frame when the version has properties.
  - The editor's preview has a **Props** panel driven by the base version's properties.
  - Every valid change rewrites one generated file, `/__codeatlas/props.json`, which the generated React entry spreads onto the preview's default export. Values are JSON data and never code.
  - Invalid input (bad JSON, out-of-range numbers, an empty required field) shows a message and keeps the last valid value. **Reset** restores the defaults.
- **Viewports (FR-RUN-05, D-34):** presets Full, Desktop 1280, Laptop 1024, Tablet 768 and Mobile 375 in the asset Preview tab and in the editor. The frame scrolls horizontally when the panel is narrower.
- **Configuration export (D-37):** **Download JSON** (`{ asset, version, props }`) and **Copy JSX** (`<AssetName prop={…} />`).
- **Configuration tab:** asset detail lists each property's name, label, kind, default and options, or says there are none.
- **Scratch Workspace (FR-SCR-01, D-35):**
  - `/scratch` lists private scratch projects, with an option to show archived ones.
  - **New scratch project** takes a name and a template, and creates the template's starter file.
  - Projects can be renamed, archived and restored.
  - `/scratch/$uid` opens the shared editor: same panels, preview, viewports and template select, but no Reset.
  - The sidebar item is enabled, and the dashboard has an **Open Scratch Workspace** quick action (FR-DASH-05).
- **Promote to asset (FR-SCR-02, D-36):**
  - From the list or the editor header, a dialog asks for the usual asset fields.
  - In one transaction the server registers the asset with version 1.0.0, holding the scratch project's saved files. It also turns the project into that asset's editor workspace, keeping files, template and tabs.
  - The dialog asks to save unsaved edits first, and a stale revision is a 409. Then the asset's page opens: document it next in Edit content.
  - Nothing is ever registered automatically.

## Files

| Area | Main files |
|---|---|
| Domain | `Domain/Assets/AssetVersion.cs` (`AssetProperty`, `PropertyKind`) |
| Use cases | `Features/Versions/PropertyRules.cs`; `VersionSnapshot`/`VersionService` carry properties; `Features/Workspaces/WorkspaceService.cs` (scratch list/create/rename/archive/restore, `PromoteAsync`); `AssetService.PrepareNewAsync`, and `RegisterAsync` with an `attach` hook |
| Persistence | `AssetPropertyConfiguration`, jsonb on Postgres only, migration `AddAssetProperties` |
| API | `WorkspacesController` (`GET/POST /workspaces`, `name`, `archive`, `restore`, `promote`) |
| Frontend API | `src/api/versions` (property types), `src/api/workspaces` (scratch and promote) |
| Configuration | `src/components/configuration/` (`property-kinds`, `property-control`, `json-control`, `config-panel`, `config-export`, `viewports`, `viewport-bar`) |
| Preview | `buildPreview(…, props)` and `GENERATED_PROPS`; `PreviewPanel` gains `props` and `width` |
| Editor | `editor-preview.tsx` (viewports, Props panel), `workspace-screen.tsx` (shared page wiring), optional Reset |
| Pages | `assets/detail/_components/{preview-tab,configuration-tab}.tsx`; `assets/content/{properties-section.tsx,property-form.ts}`; `assets/form/asset-fields.tsx` (shared by Register and Promote); `scratch/` (list, dialogs, `workspace/`) |
| Shared | `src/utils/download-text.ts` (editor Download and JSON export) |
| Tests | `PropertyTests.cs`, `ScratchTests.cs`; `src/test/components/configuration/`, `workspace-editor/editor-props.test.tsx`, `pages/assets/asset-content-properties.test.tsx`, `pages/scratch/scratch.test.tsx`, detail tests (exit criterion, Configuration tab), builder props test |

## Architectural decisions

D-31…D-37 are in `docs/ai/registers.md`. Owner choices (2026-12-01):
- properties are part of the version snapshot
- promote turns the scratch project into the asset's workspace
- object and array controls are validated JSON text

The planned `PUT …/versions/{v}/properties` endpoint was dropped (D-31), so versions stay immutable.

## Database changes

There is one additive migration, `AddAssetProperties`. I reviewed it: it contains only `CreateTable` and `CreateIndex` calls (the drop is in `Down`). The drift check reports no pending changes for either context.

`AssetProperty` has its own surrogate key, `Uid` and the audit columns. It has a unique index on (AssetVersionId, Name) and is deleted in cascade with its version. Scratch projects reuse `EditorWorkspace.Kind` and the nullable `AssetId`, so there is no workspace column change. ERD v2.3 (Set 5).

## API changes

See `docs/architecture/api.md` § Phase 5:
- version snapshots and details carry `properties`
- `GET/POST /workspaces`
- `PUT /workspaces/{uid}/name`
- `POST /workspaces/{uid}/archive`, `/restore` and `/promote`
- Reset on a scratch project returns 400

## Tests performed (2026-12-01, this machine)

| Check | Result |
|---|---|
| `dotnet build` / `dotnet test` (SQLite) | 157 passed (21 new: 16 property, 5 scratch/promote) |
| `ef migrations has-pending-model-changes` (App, Logs) | no changes |
| `ci:check`, `npm test`, `npm run build` | pass. The entry chunk is 432 kB (438 kB in Phase 4). Scratch and the editor screen are their own lazy chunks |
| `check:compliance`, `check:leaks` | clean |
| HTTP smoke on SQLite (fresh database) | 12/12, listed below |

The smoke run checked:

- **Properties:** a version saved with properties and read back in order; an invalid default gives 400.
- **Scratch:** create, save drafts, rename and list; Reset on scratch gives 400; an anonymous list gives 401.
- **Promote:** the asset is at 1.0.0 with the saved files; the same workspace now belongs to the asset; it has left the scratch list.

**Exit criteria:**

- **"Changing a control re-renders the preview":** `asset-detail.test.tsx` runs the real detail page, configuration panel, builder and preview panel with a plain frame. Choosing another option changes the `props.json` the frame receives. `editor-props.test.tsx` checks the same in the editor.
- **"Scratch → asset flow works":** `ScratchTests.Promote_registers_version_1_0_0_and_turns_the_scratch_into_the_asset_workspace` and the smoke run cover the server. `scratch.test.tsx` covers the create and promote dialogs.

## Known limitations

- **Not verified here:** in a real browser, a control change re-rendering the hosted Sandpack frame. The props travel as a regenerated JSON file, which Sandpack re-bundles. Postgres is checked by CI after a push.
- Props are data only: the 8 kinds cannot express functions, React nodes or callbacks.
- The editor's Props panel uses the **base** version's properties. Properties added in Edit content show up in the editor after Reset to the new version. Scratch projects have no properties until they are promoted and saved with some.
- Properties apply to React previews only. TypeScript-console and HTML previews ignore them.
- The scratch list shows the 200 most recently changed projects. It is not paged, which is enough for one owner.
- Plan deviation: **Promote to asset** sits in the scratch editor's page header, not in the editor toolbar, beside the project name. The toolbar is shared with asset workspaces.

## Remaining work

Next is Phase 6 (Version management), per `roadmap.md`. To reach `development`: push and open the PR when the owner says so, confirm CI (including Postgres), and click through a configurable preview in a browser.
