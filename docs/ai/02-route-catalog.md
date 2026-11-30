# Route catalog / UI screen inventory

> Owner: repo owner. Measured on 2026-11-30. Routes are declared only in `src/routes/router.tsx`; sidebar entries in `src/layouts/nav-items.ts`. Every data screen renders loading, empty, error and success states.

| Route | Screen | Access | Main parts | Phase |
|---|---|---|---|---|
| `/` | Dashboard | anon (Public data) / owner | stat tiles (total + per type), technology distribution, recently added, recently modified; owner: "Register asset" | 1 |
| `/login` | Sign in | anon | user name, password (RHF + Zod), redirect back | 1 |
| `/account` | Account | owner | user name, email, last sign-in | 1 |
| `/library/$typeCode` (`components`, `utilities` → helper, `hooks`, `snippets`) | Asset list per type | anon (Public) / owner | search, category + technology filters, sort, server paging; owner: visibility + archived filters, "New" | 1 |
| `/assets/$slug` | Asset detail | anon (Public) / owner | overview (type, category, technology, visibility, dates), tabs placeholder for preview/config/source/docs/versions (later phases, disabled with phase label); owner: edit, archive/restore | 1 (overview) → 2–6 |
| `/assets/new`, `/assets/$slug/edit` | Asset form | owner | name, summary, type, category, technology, visibility | 1 |
| `/categories` | Categories | anon (read) / owner | tree-ordered list with parent, asset count; owner: create/edit dialog, archive/restore | 1 |
| `/settings` | Settings | owner | tabs: Asset types, Technologies (list + dialog, archive/restore) | 1 |
| `/tags` | Tags | owner | list, rename, archive | 2 |
| `/documentation` | Documentation index | anon / owner | assets with docs, Markdown viewer | 2 |
| `/editor/$workspaceUid` | Editor | owner | file tree, Monaco tabs, preview, bottom panel, toolbar | 3–4 |
| `/scratch` | Scratch Workspace | owner | scratch projects list, open in editor, promote to asset | 5 |
| (dialog) Ctrl+K | Command palette | anon / owner | asset search (names, summaries), navigation commands | 1 (assets + nav) → 2 |
| `*` | Not found | anon | friendly 404 | 1 |

Sidebar (FR-NAV-01): Dashboard, Components, Utilities, Custom Hooks, Snippets, Documentation (Phase 2, disabled), Scratch Workspace (Phase 5, disabled), Categories, Tags (Phase 2, disabled), Settings (owner).
