# Route catalog / UI screen inventory

> Owner: repo owner. Measured on 2026-12-01 (Phase 5). Routes are declared only in `src/routes/router.tsx`; sidebar entries in `src/layouts/nav-items.ts`. Every data screen renders loading, empty, error and success states.

| Route | Screen | Access | Main parts | Phase |
|---|---|---|---|---|
| `/` | Dashboard | anon (Public data) / owner | stat tiles (total + per type), technology distribution, recently added, recently modified, frequently accessed; owner: favorites, "Open Scratch Workspace", "Register asset" | 1–2, 5 |
| `/login` | Sign in | anon | user name, password (RHF + Zod), redirect back | 1 |
| `/account` | Account | owner | user name, email, last sign-in | 1 |
| `/library/$typeCode` (`components`, `utilities` → helper, `hooks`, `snippets`) | Asset list per type | anon (Public) / owner | search (names, summaries, tags), category + technology + tag filters, sort, server paging, tag chips on rows; owner: visibility + archived filters, "New" | 1–2 |
| `/assets/$slug?tab=` | Asset detail | anon (Public) / owner | tabs kept in the URL: overview (overview doc, metadata, views), preview (live preview of the current version in the bundler's separate-origin frame, viewport presets, Run again, status, console; configuration panel with controls, Reset, Download JSON and Copy JSX when the version has properties), configuration (property list: name, label, kind, default, options), source (file list + highlighted code, copy), documentation (sections, sanitized Markdown), examples (code + input/output JSON), dependencies, tests (only when test files exist), history (version list); owner: favorite, open in editor, edit content, edit details, archive/restore, an edit link per doc section; one view counted per visit | 2–5 |
| `/assets/$slug/content?part=&section=` | Content editor | owner | parts: files (add/rename/remove, path, language, plain-text content), creates a version on save until the Phase 6 version UI replaces this flow, documentation (section picker, Markdown + live sanitized preview), examples, dependencies (npm/NuGet/asset search), properties (name, label, kind, kind options, default, required, reorder; Phase 5); "Save version…" dialog (bump, description, next number); unsaved-changes guard | 2 |
| `/assets/new`, `/assets/$slug/edit` | Asset form | owner | name, summary, type, category, technology, visibility; tags (picker with inline create, Phase 2) | 1–2 |
| `/categories` | Categories | anon (read) / owner | tree-ordered list with parent, asset count; owner: create/edit dialog, archive/restore | 1 |
| `/settings` | Settings | owner | tabs: Asset types, Technologies (list + dialog, archive/restore); Preview packages (allow-list per template, add/edit dialog, archive/restore, Phase 4) | 1, 4 |
| `/tags` | Tags | owner | search, paged list with asset counts, create/rename dialog, archive/restore, show archived | 2 |
| `/documentation?asset=` | Documentation | anon (Public) / owner | searchable, paged list of assets with docs; the selected asset's docs rendered; link to the asset | 2 |
| `/assets/$slug/workspace` | Editor (asset drafts) | owner | lazy `WorkspaceEditor`: explorer (create/rename/delete files and folders, keyboard tree), Monaco tabs with unsaved dots, live preview of the buffers (viewport presets, Props panel from the base version's properties, template select, auto refresh setting, starter entry file), Problems | Console tabs with a preview status chip, toolbar (Save, Run (Ctrl+Enter), Format, Undo/Redo, Find, panel toggles, Download active file, Reset, settings), Ctrl+S / Ctrl+Shift+F / Ctrl+P / Ctrl+Enter; tabs, active file, layout and settings restored from the server; stale-version and save-conflict notices; unsaved-changes guard | 3–5 |
| `/scratch` | Scratch Workspace | owner | scratch projects list (name, template, files, updated; show archived), New scratch project dialog (name, template, starter file), rename, archive/restore, Promote to asset dialog (asset fields) | 5 |
| `/scratch/$uid` | Editor (scratch project) | owner | the shared editor (same panels, preview and viewports as the asset editor; no Reset), Promote to asset in the header (asks to save first) | 5 |
| (dialog) Ctrl+K | Command palette | anon / owner | `/search` across names, summaries, tags and docs (the hint shows where it matched), navigation commands | 2 |
| `*` | Not found | anon | friendly 404 | 1 |

Sidebar (FR-NAV-01): Dashboard, Components, Utilities, Custom Hooks, Snippets, Documentation, Scratch Workspace (owner), Categories, Tags (owner), Settings (owner).
