# CodeAtlas — frontend architecture

Builds on `docs/ai/foundation-frontend.md` (stack, client, theme, forms, compliance). This file records what is specific to CodeAtlas.

## 1. Layout (React pack layout, D-08)

The brief suggested `src/features/<feature>/`. CodeAtlas keeps the harness layout so the compliance rules apply unchanged; each feature is still self-contained, split by layer:

| Brief's feature folder | Here |
|---|---|
| `features/<f>/api, query, mutation, keys, types` | `src/api/<f>/<f>.api.ts`, `.queries.ts`, `.mutations.ts`, `.keys.ts`, `.types.ts`, `index.ts` |
| `features/<f>/pages` | `src/pages/<f>/…` |
| `features/<f>/components` | `src/pages/<f>/_components/` (feature-only) or `src/components/shared/` (reused) |
| `features/<f>/hooks` | inside the API module (data hooks) or `src/hooks/` (UI hooks) |
| `app/routes, providers, layouts` | `src/routes/router.tsx`, `src/app.tsx`, `src/layouts/` |
| `shared/` | `src/components/{ui,shared}`, `src/hooks`, `src/utils`, `src/constants` |
| `services/api, auth` | `src/api/client.ts`, `src/api/auth/`, `src/stores/auth-store.ts` |

## 2. Modules

| Module (`src/api/…`) | Pages (`src/pages/…`) | Phase |
|---|---|---|
| `auth` | `auth/login`, `account` | 1 |
| `dashboard` | `dashboard` | 1 |
| `assets` | `assets` (list per type: components, utilities, hooks, snippets), `assets/detail` | 1 (metadata) → 2 |
| `asset-types`, `technologies`, `categories` | `settings/asset-types`, `settings/technologies`, `categories` | 1 |
| `tags`, `versions`, `search` (and `assets` extended: tags, favorite, view) | `tags`, `documentation`, `assets/detail` (tabs, history with restore), `assets/content` (editor + save-version dialog), `assets/version` (route `/assets/$slug/versions/$version`), `assets/compare` (route `/assets/$slug/compare`, lazy Monaco diff in `components/version-diff/`), Ctrl+K | 2, 6 |
| `workspaces` (open, save drafts, session, reset; scratch list, create, rename, archive/restore, promote) | `assets/workspace` (route `/assets/$slug/workspace`) and `scratch/workspace` (route `/scratch/$uid`) through the shared `WorkspaceScreen`; `scratch` (route `/scratch`) | 3, 5 |
| `preview` (allow-list API; previews themselves call no API) | `components/preview/` (builder, bundler guard, lazy Sandpack frame, panel) in the editor's right panel and the asset Preview tab; Settings → Preview packages | 4–5 |
| (no API) `components/configuration/` | property kinds and values schema, `ConfigPanel`, viewports, export; used by the asset Preview tab and the editor's Props panel; Edit content → Properties | 5 |
| `execution` | editor bottom panel | 7 |

## 3. State

- **Server state:** TanStack Query only. Keys per module (`assetKeys.list(params)`, `assetKeys.detail(uid)`); mutations invalidate `keys.all` of their module plus `dashboardKeys.all`.
- **URL state:** list filters, page and sort live in the route search params (`validateSearch`), so lists are shareable and survive reloads.
- **Client state:** the access token (Zustand). The editor (Phase 3) adds one store per editor instance (`components/workspace-editor/workspace-store.ts`, provided by context) for buffers, open tabs, layout and settings, persisted to `WorkspaceSession` on the server, not browser storage. No other global state without a decision in `registers.md`.

## 4. Editor engine (Phase 3+)

One `<WorkspaceEditor>` used by every asset type, the asset detail page and Scratch: file tree, Monaco with one model per file (`file:///workspace/<path>` URIs so TS module resolution works), tabs, toolbar, resizable panels. The asset-type differences are data (template, preview kind, property schema), not separate editors. Monaco and Sandpack are lazy-loaded chunks used only on editor/preview routes (NFR-PERF-02).

Built in Phase 3 (`src/components/workspace-editor/`): `@monaco-editor/react` on the local `monaco-editor` bundle with Vite `?worker` workers and React types fed to the TS worker (D-18); panels from `react-resizable-panels` via `components/ui/resizable.tsx`, layout as `{ panelId: percent }` (D-19); the code surface is a `surface` prop (default: the lazy Monaco pane), so tests run the real shell with a plain textarea surface. Ctrl+S, Ctrl+Shift+F and Ctrl+P work in the whole editor (Monaco forwards them); Ctrl+Enter runs the preview. While Monaco has focus its own chords (Ctrl+K …) win over the app's Ctrl+K palette.

Built in Phase 4 (`src/components/preview/`): `buildPreview` turns files into a Sandpack setup (template inference, entry convention with a generated React entry, dependencies = imports on the allow-list, blocked packages reported; D-26…D-28); `resolveBundler` refuses a same-origin bundler (D-25); `SandpackFrame` (lazy chunk) reports console, status and errors; `PreviewPanel` handles the states and takes the frame as a prop, so tests run the real panel with a plain frame. A Vite plugin adds the production CSP meta (`src/utils/csp.ts`, D-29).

## 5. Theming and layout

Tokens in `src/index.css` (light/dark), `bg-sidebar` collapsible sidebar, documentation-style asset pages (content column + optional configuration panel), editor routes use the full viewport. lucide-react icons only; no decorative cards beyond the dashboard stats.

## 6. Testing

Vitest + Testing Library in `src/test/<module>/…`: client and error mapping, every form's validation, list states (loading/empty/error/data), signed-out vs signed-in controls, sidebar/theme, and (Phase 3+) editor file operations and workspace restore. Only `@/api/client` is mocked (E3).
