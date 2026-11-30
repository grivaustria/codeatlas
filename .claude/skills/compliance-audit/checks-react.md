# Compliance checks: React + TanStack Query pack

Stack table for the `compliance-audit` skill. Rule IDs match `scripts/compliance-rules.react.mjs`. Checks with no search (marked by reading) are the **structural** checks that diff mode runs on the files `check:compliance` lists under "Needs structural audit".

> Measured on `<branch>` @ <short-sha>, <YYYY-MM-DD>. Adjust paths (`src/api/`, `src/pages/`, `src/test/`) and component names to your repo when you install the pack.

## Target kinds

| Path shape | Kind | Run |
| --- | --- | --- |
| `src/api/<module>/` | API module | §A + core §D |
| page folder with `index.tsx` + a `*-list.tsx` | List screen | §B + §C + core §D (and §A via the fan-out) |
| `modals/` folder, or one modal file | Modal CRUD | §C + core §D |
| `<test root>/<module>/<feature>/` | Test folder | core §E |
| any other `.ts` / `.tsx` | — | core §D + §D-react |

### §A: API module (`src/api/<module>/`). Baseline: `docs/ai/templates/api-template.md`

| # | Check | Search | Pass |
| --- | --- | --- | --- |
| A1 | The 5-file split | list the folder | `*.types.ts`, `*.keys.ts`, `*.api.ts`, `*.queries.ts`, `*.mutations.ts` all present |
| A2 | Barrel exists and re-exports all five | read `index.ts` | One `export *` per file. A missing `index.ts` is common in older modules |
| A3 | No hardcoded endpoint path | `apiClient\.(get\|post\|put\|patch\|delete)(<[^>]*>)?\(\s*['"\`]/` in `*.api.ts` | **0 hits.** Paths come from `@/constants/endpoints`, whose service prefix routes through `vite/proxy.ts` |
| A4 | `paged` / `pickerSearch` nested under `lists()` | `paged:\|pickerSearch:` in `*.keys.ts` | Each spreads `...xKeys.lists()`. If it spreads `xKeys.all`, mutations won't refresh the table |
| A5 | Paged query uses the shared options | `pagedQueryOptions` in `*.queries.ts` | Spread into `useXPaged`. Without it, rows blank out on every page change |
| A6 | Picker query likewise | `pickerQueryOptions` in `*.queries.ts` | Spread into `useXPickerSearch`, **and `enabled` passed through**; otherwise it fires on page load |
| A7 | Mutations invalidate the root key | `invalidateQueries` in `*.mutations.ts` | Every mutation uses `queryKey: xKeys.all` |
| A8 | Mapper has the audit-name fallbacks | `createdUserName\|updatedUserName` in `*.api.ts` | Present if there's a `toXRecord` mapper; otherwise the View modal's "Created By" is empty |
| A9 | Only the shared client | `fetch\(\|axios` under `src/api` (exclude `src/api/client.ts`) | **0 hits** in the module. Only `apiClient` / `auditApiClient` from `src/api/client.ts` |
| A10 | No whole-table load | `fetchAllPages` in `*.api.ts` | **0 hits in new or changed code**. An existing one is listed as debt. Dropdowns use the picker query |
| A11 | On-demand lookups accept `enabled` | `export const useX` in `*.queries.ts` | A lookup used by a filter or modal takes `enabled = true` as its last argument |
| A12 | Form helpers beside the types | `validate\w+Form\|to\w+Payload` in `*.types.ts` | A module whose screen has a form exports `validateXForm` and `toXPayload` |

### §B: List screen (parent `index.tsx` + `*-list.tsx`)

| # | Check | Search | Pass |
| --- | --- | --- | --- |
| B1 | All six pager props reach `DataTable` | `page=\{\|pageSize=\{\|totalCount=\{\|onPageChange=\{\|onPageSizeChange=\{\|isFetching=\{` in the list | All six present |
| B2 | `isLoading` is wired too | `isLoading=\{` in the list | Present. **`isFetching` without `isLoading` is the pager-vanishing bug**: report it as a violation, not a warning |
| B3 | Server search declared | `serverSearch` in the list | Present whenever the parent sends a search term to the query |
| B4 | No `searchFields` alongside it | `searchFields` in the list | **0 hits** when `serverSearch` is set (ignore `src/components/shared/data-table/index.tsx`) |
| B5 | Debounced term sent, not raw | `searchTerm:\|debouncedTerm` in the parent | The query receives `debouncedTerm` |
| B6 | Every sortable column is sortable | `sortable: true` in the list, `SORT_FIELDS` in the parent | Each sortable `key` has a `SORT_FIELDS` entry |
| B7 | Filter options don't come from the page or a whole table | `filterable: true` in the list | Each has `filterOptions` from a constant or a searched `renderFilter`. Options built from the loaded rows, or from a `fetchAllPages` lookup, are violations |
| B8 | Status column keys off the label | `key: 'isActive'` in the list | Must be `'isActiveLabel'` |
| B9 | Stat cards read server counts | `records\.length\|items\.length` near `StatCard` | **0 hits.** The cards use their own one-row queries |
| B10 | The list is pure | `useState\|modals/` in the list | **0 hits** |
| B11 | Page resets when results narrow | `resetDeps`, or `if (page !== 1) setPage(1)` | Local-paged: all narrowing values in `useTablePagination([...])`. URL-paged: reset in the search callback and each sort/filter handler |
| B12 | URL modals don't wipe params | `setSearchParams\(\{\}\)` | **0 hits.** Use `useUpdateSearchParams` |
| B13 | Load error shown | `role="alert"` in the parent | An inline alert with Retry when the table query fails |

### §C: Modal CRUD (`modals/`)

| # | Check | Search | Pass |
| --- | --- | --- | --- |
| C1 | Only the standard filenames | list `modals/` | `create-modal.tsx`, `edit-modal.tsx`, `view-modal.tsx`, `delete-modal.tsx`, `restore-modal.tsx`, plus feature extras named `<action>-modal.tsx` |
| C2 | Shell styles from the shared constants | `@/components/styles/modals/` in each modal | Imported. Hardcoded modal-shell `className`s are violations |
| C3 | `initialFormData` memoized | `initialFormData` in create/edit | Wrapped in `useMemo`; a bare literal loops the reset `useEffect` |
| C4 | No stray-click dismissal | `disablePointerDismissal` | On every `<Dialog>` |
| C5 | Mutations go through `tryCatch` | `tryCatch` in the parent; `showSuccessToast\|showErrorToast` | `tryCatch` present; a bare `try {` + toast pair is the violation |
| C6 | Code / name inputs filter their text | `filterColumnValues\|filterNameValues` | Every code field uses `filterColumnValues`, every name field `filterNameValues` |
| C7 | No hand-rolled counter | `\.length\}/` | **0 hits** (ignore `src/components/shared/input-field/index.tsx`) |
| C8 | Form validated | `validate\w+Form` in create/edit, `errorMessage=` on fields | Submit runs `validateXForm` and shows errors per field; `isRequired` alone is not enough (`CLAUDE.md` §3 Forms) |
| C9 | Date ranges validated | `startDate\|dateFrom` | Each start/end pair has `min`/`max` **and** a submit guard for `end < start` |
| C10 | Audit card is last | `Audit Information` in `view-modal.tsx` | It's the final `SectionCard` |
| C11 | Guard clause | `if (!record) return null` | In the edit, view, delete and restore modals |

### §D-react: Any React file (in addition to core §D)

| # | Check | Search | Pass |
| --- | --- | --- | --- |
| D2 | No `interface` | `^\s*(export )?interface ` | 0 hits in new code (ESLint warns). Existing ones: list as debt |
| D3 | No `switch` | `switch \(` | 0 hits in new code (ESLint warns). Use plain `if` with early returns |
| D4 | No `.at()` | `\.at\(` | 0 hits (`lib` is ES2020) |
| D5 | No `continue` | `continue;` | 0 hits (ESLint error) |
| D6 | Filename isn't bare-generic | the filename | Not `list.tsx`, `form.tsx`, `table.tsx`, `board.tsx`, `modal.tsx` (modal files inside `modals/` are the exception) |
| D7 | No new `react-icons` | `react-icons` | 0 hits in page and feature files. `src/components/ui/` and `shared/data-table` are exempt unless that migration is the task |
| D8 | No `dark:` | `dark:` | 0 hits in new UI |
| D9 | Canonical Tailwind classes | `-\[var\(--`, and arbitrary on-scale sizes like `h-\[96px\]` | `bg-[var(--x)]` → `bg-(--x)`; an on-scale arbitrary value → the scale class. Off-scale values like `gap-[7px]` are fine |
| D10 | No co-located `.css` | `*.css` beside the file | Tailwind utilities instead |
| D11 | No data hooks in pages | `useQuery\(\|useInfiniteQuery\(\|useMutation\(` under `src/pages` | 0 hits; go through hooks in `src/api/<module>/` |
| D12 | Dummy data named as such | in `src/data/` | Exported identifier `dummy_*`, file `dummy-*` |
| D13 | Icons are components | `<svg` | 0 hits. Use `lucide-react`, with `<Icon icon={X} />` in row actions |

## Review checklist (condensed)

**API module**
- [ ] Endpoint in `endpoints.ts`; all five files plus `index.ts`.
- [ ] `getXPaged` on `fetchPage`, `includeInactive = true` by default; **no new `fetchAllPages`**.
- [ ] Params sent only when set; multi-selects comma-joined; sort only when sorted.
- [ ] `paged` / `pickerSearch` under `lists()`; mutations invalidate `xKeys.all`.
- [ ] `useXPaged` spreads `pagedQueryOptions`; `useXPickerSearch` spreads `pickerQueryOptions` and passes `enabled`.
- [ ] `validateXForm` + `toXPayload` in `*.types.ts` when there is a form.

**List table**
- [ ] `useUrlPagination` (default) or `useTablePagination`, with the paged hook.
- [ ] Every narrowing value resets to page 1.
- [ ] Six pager props plus a separate `isLoading`.
- [ ] `debouncedTerm` sent; `isSearching` computed in the parent; `serverSearch` set; no `searchFields`.
- [ ] Every `sortable` column has a `SORT_FIELDS` entry.
- [ ] Filter options come from a constant or a searched `renderFilter`, never from the page or a whole table.
- [ ] `isActiveLabel` on the rows.
- [ ] Stat cards from one-row queries.
- [ ] The list is pure; handlers take the whole record.
- [ ] Load error has `role="alert"` + Retry.

**Modal CRUD**
- [ ] `initialFormData` in `useMemo`; options arrays memoized.
- [ ] Shell styles from the constants.
- [ ] Code/name fields filtered.
- [ ] `validateXForm` with per-field errors; date pairs have `min`/`max` plus a submit guard.
- [ ] Mutations through `tryCatch`.
- [ ] Audit Information last.

**SearchPicker**
- [ ] `useXPickerSearch(term, enabled, filter?)` as a `useInfiniteQuery`, with `PICKER_PAGE_SIZE`, `includeInactive: false`, `searchTerm: term || undefined`, and `enabled` passed through.
- [ ] `RecordPickerField` for plain records; a wrapper only for real extra logic, living in the owning module.
- [ ] `selectedOption` passed in Edit/Copy.
- [ ] A `RECENT_*` key for reference records only, **never on a picker of people**.

**Tests**
- [ ] `src/test/<module>/<feature>/`, `@/` imports, only `@/api/client` + `Layout` faked.
- [ ] Role/label queries, `userEvent`; no `.skip`/`.only`, no weakened assertion.
- [ ] `npm run check:all` before the PR (`CLAUDE.md` §8).

**Any file**
- [ ] 500 lines or fewer; no `interface`, `switch`, `.at()` or `continue` in new code.
- [ ] Filename not bare-generic.
- [ ] No new `react-icons`; canonical Tailwind; mobile-first; no `dark:`; no co-located `.css`.
- [ ] No data hooks in pages; no raw `fetch`/`axios`; no `console.*`.
- [ ] No personal data in browser storage.
- [ ] Comments minimal; `TODO(<team>)` for code waiting on another team.
