# Frontend foundation

> Installed by the `frontend-foundation` pack at the repo root. It follows the React pack layout (`docs/ai/05-recipes.md`, `scripts/compliance-rules.react.mjs`), so the compliance rules apply without changes. Change the foundation in the kit rather than drifting per screen.

## 1. Stack

| Piece | Version (`package.json`) | Notes |
|---|---|---|
| React / React DOM | ^19.2 | StrictMode on |
| Vite | ^7.2 | `@` → `src/`; dev proxy `/api` → `http://localhost:5000` |
| TypeScript | ~5.9, strict | one `tsconfig.json`; `npm run type-check` = `tsc --noEmit` |
| Tailwind CSS | ^4.1 | tokens in `src/index.css` only (rule D10) |
| shadcn/ui (new-york) + Radix | `radix-ui` ^1.4 | `components.json`; primitives in `src/components/ui/` |
| TanStack Query | ^5 | server state; defaults in `src/api/query-client.ts` |
| TanStack Router | ^1 | code-based routes in `src/routes/router.tsx` |
| React Hook Form + Zod | ^7 / ^4 (`@hookform/resolvers` ~5.2) | every form; resolvers ≥ 5.3 declare `ajv@8` as a peer, which breaks `npm ci` next to ESLint's `ajv@6` |
| Zustand | ^5 | only for client state that isn't server state (the access token) |
| Vitest + Testing Library | ^3.2 / ^16 | jsdom; tests in `src/test/` (rule E5) |
| ESLint 9 + Prettier 3 | | `type` not `interface`, no `switch`, no `continue`, no `any` |

Vitest stays on 3.x: Vitest 4 trips an npm 10 resolver bug (`Cannot read properties of null (reading 'edgesOut')`). Move to 4 once `npm install` succeeds with it.

## 2. Layout

```
src/
├── main.tsx  app.tsx  index.css
├── api/                      client.ts (the only fetch), query-client.ts, api-types.ts
│   └── <module>/             <module>.api.ts  .keys.ts  .queries.ts  .mutations.ts  .types.ts  index.ts
├── pages/<area>/<screen>/    index.tsx (+ local parts, schemas); pages never call useQuery/useMutation (D11)
├── components/ui/            shadcn/ui-style primitives (button, input, label, card, …)
├── components/shared/        app building blocks: state views, form-field, pager, error pages, theme toggle
├── layouts/                  app-shell.tsx (collapsible sidebar + header), nav-items.ts
├── routes/router.tsx         route tree, guards (requireSession), 404 + error boundary
├── hooks/  stores/  utils/  constants/ (endpoints, storage-keys, search)
└── test/                     setup.ts + <same path as the code>/*.test.ts(x)
```

## 3. Rules the starter already follows

- **One HTTP client.** `apiRequest` / `apiPaged` (`src/api/client.ts`) unwrap the `{ data, error, meta }` envelope, throw `ApiError(status, type, message)`, send the bearer token when `auth: true`, and refresh the session once on a 401. No other file calls `fetch` (A9). Paths come from `src/constants/endpoints.ts` (A3).
- **Tokens.** The access token lives in memory (Zustand); the refresh token in sessionStorage under `STORAGE_KEYS.refreshToken`. Browser storage only through `STORAGE_KEYS` (preferences, session plumbing; never personal data).
- **Every data view has four states**: `LoadingState`, `ErrorState` (friendly text from `describeError`, with retry), `EmptyState`, data. Errors never show server internals.
- **Forms**: a Zod schema next to the page mirrors the backend's DataAnnotations; `useForm({ resolver: zodResolver(schema) })`; `FormField` wires label, `aria-invalid`, `aria-describedby` and the message. Server validation errors (`VALIDATION_ERROR`) show as a list via `ErrorState`.
- **Theme**: light/dark via the `dark` class on `<html>` (`useTheme`, plus an inline script in `index.html` so there is no flash). Components use tokens (`bg-background`, `text-muted-foreground`, `bg-sidebar`, …), never `dark:` utilities (D8). After `npx shadcn@latest add <component>`, delete any `dark:` classes it generated; the tokens already cover dark mode.
- **Auth-only routes** use `beforeLoad: requireSession` (renews from the refresh token, else redirects to `/login?redirect=…`). Hide write controls when `useIsSignedIn()` is false; the API enforces it anyway.
- **Sidebar** entries live in `layouts/nav-items.ts`. Something not built yet gets `comingSoon: 'Phase N'` (shown disabled), never a mock screen.
- **Accessibility**: icon-only buttons have `aria-label`; icons are `aria-hidden`; tests query by role and label (E4).

## 4. Run it

```bash
npm install
npm run dev            # http://localhost:5173 (API at http://localhost:5000 via the proxy)
npm test               # Vitest once; npm run test:watch while coding
npm run ci:check       # type-check + lint + format check (the precommit hook runs format, then this)
npm run build
```

Set `VITE_API_BASE_URL` (in `.env.local`) only when the API is on another origin. Anything `VITE_*` is public: never a secret.

## 5. Recipe: add a module (e.g. invoices)

1. **Endpoints**: add `invoices: { list: '/api/invoices', item: (uid: string) => '/api/invoices/' + uid }` to `ENDPOINTS`.
2. **API module** `src/api/invoices/`: `invoices.types.ts` (DTO, input, `InvoiceListParams = PagedParams & { … }`), `invoices.api.ts` (`apiPaged`/`apiRequest` calls with `auth: true` for writes), `invoices.keys.ts` (`all`, `list(params)`, `detail(uid)`), `invoices.queries.ts` (`useInvoices(params)` with `placeholderData: keepPreviousData`, `useInvoice(uid)`), `invoices.mutations.ts` (create/update/archive; invalidate `invoiceKeys.all`), `index.ts`.
3. **Page** `src/pages/invoices/index.tsx`: search box with `useDebouncedValue` (min `MIN_SEARCH_LENGTH`), filters, list, `Pager`; every state rendered. Detail/edit as dialogs or a nested route (see `docs/ai/05-recipes.md` for the modal CRUD pattern).
4. **Form schema** `src/pages/invoices/invoice-schema.ts` (Zod) + `FormField`s.
5. **Route** in `router.tsx` (lazy) and a `NAV_ITEMS` entry.
6. **Tests** in `src/test/pages/invoices/…`: validation before submit, error state, empty state, paging; mock only `@/api/client` (E3).

## 6. Done checklist for a frontend change

- [ ] `npm run ci:check`, `npm test` and `npm run build` pass
- [ ] `npm run check:compliance` has no violations
- [ ] Loading, empty, error and success states all render
- [ ] No `fetch` outside `src/api/client.ts`, no hard-coded `/api/` paths, no `dark:`, no `any`
