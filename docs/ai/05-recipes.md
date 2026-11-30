# Screen recipes

How to build the common screen shapes in this repo: modal CRUD, server-paged list tables, on-demand loading, the SearchPicker, and URL state. The rules are in `CLAUDE.md`; this file says how to follow them. Copy-paste baselines: `docs/ai/templates/api-template.md` and `docs/ai/templates/standard-template.md`. Audit existing code with the `compliance-audit` skill.

> Measured on `<branch>` @ <short-sha>, <YYYY-MM-DD>. Owner: <role>. Update when: the shared client, `DataTable`, the picker or the module pattern changes. Treat it as claims to verify (`CLAUDE.md` §9).

**Canonical reference:** `<reference module>`, the best-built list screen in this repo (API `src/api/<group>/<module>/`, page `src/pages/modules/<group>/<module>/`). The examples here use a `Bank` entity with an `Organization` filter. When you choose the reference, list the parts of it **not** to copy, for example:
- a whole-table loader (`getAllX` on `fetchAllPages`)
- a filter whose options come from a whole-table load
- `isRequired`-only form validation

---

## 1. Modal CRUD: one standard pattern

This applies to any screen that is "a list plus Create / Edit / View / Deactivate / Activate modals", in every feature area. Take the subset the feature needs. A feature with only Create / Edit / View omits `delete-modal.tsx` and `restore-modal.tsx`.

What never changes:
- the folder layout
- the modal file names
- the shared style constants
- the prop contracts
- the pure-list rule

### 1.1 Folder structure

```
<screen-folder>/
├── index.tsx                    ← parent: state, mutations, ALL modals
└── _components/
    ├── <entity>-list.tsx        ← pure list (no modals inside)
    ├── hooks/                   ← optional, hooks used only by this module
    └── modals/
        ├── create-modal.tsx
        ├── edit-modal.tsx
        ├── view-modal.tsx
        ├── delete-modal.tsx     ← Deactivate
        └── restore-modal.tsx    ← Activate
```

- New modules use `_components/`. Older modules use `components/`; don't rename them only for that.
- **Modal files keep these exact names.** The `modals/` folder scopes them, so they take no module prefix.
- **The list file is entity-prefixed** (`bank-list.tsx` / `BankList`).
- Exported component names put the entity first, then the role: `BankCreateModal`, `BankViewModal`, `BankDeactivateModal`. Never a bare `CreateModal`.
- `delete-modal.tsx` is a **Deactivate** modal and `restore-modal.tsx` an **Activate** modal: reference records are status-toggled, not hard-deleted.
  - A feature that really hard-deletes keeps `delete-modal.tsx` with Delete wording and has no `restore-modal.tsx`.
- An extra modal (`approve-modal.tsx`, `import-modal.tsx`) goes in the same folder with the same contract shape.

### 1.2 Shared modal styles: never hardcode the modal shell

```tsx
import { createModalStyles as c } from '@/components/styles/modals/create-modal-styles';
import { editModalStyles as e } from '@/components/styles/modals/edit-modal-styles';
import { viewModalStyles as v } from '@/components/styles/modals/view-modal-styles';
import { deleteModalStyles as d } from '@/components/styles/modals/delete-modal-styles';
import { restoreModalStyles as r } from '@/components/styles/modals/restore-modal-styles';
```

Copy the keys exactly as the style files spell them, typos included; renaming a key is its own change.

| Alias | Keys |
| --- | --- |
| `c.*` | `CreateDialogConent` *(sic)*, `CreateHeader`, `CreateTitle`, `CreateDescription`, `CreateForm`, `CreateBody`, `CreateFooter` |
| `e.*` | `EditDialogContent`, `EditHeader`, `EditTitle`, `EditDescription`, `EditForm`, `EditBody`, `EditFooter` |
| `v.*` | `ViewDialogContent`, `ViewHeader`, `ViewTitle`, `ViewBody` |
| `d.*` | `DeleteDialogContent`, `DeleteHeader`, `DeleteTitle`, `DeleteDescription`, `DeleteDescritionSpan` *(sic)*, `DeleteFooter` |
| `r.*` | `RestoreDialogContent`, `RestoreHeader`, `RestoreTitle`, `RestoreDescription`, `RestoreDescritionSpan` *(sic)*, `RestoreFooter` |

Fields inside the modal body are styled with ordinary Tailwind utilities.

### 1.3 Modal contracts

All five open as `<Dialog open={isOpen} onOpenChange={onClose} disablePointerDismissal>`.

**create-modal**
- Props: `{ isOpen, onClose, onSave, isSaving, ...options }`.
- `initialFormData` is wrapped in `useMemo`, and the form resets in `useEffect` when `isOpen` turns true.
- The button reads `isSaving ? 'Creating...' : 'Create'`.

**edit-modal**
- Same as create, plus the `record` prop and `if (!record) return null;`.
- Initial values come from a `toFormState(record)` helper; the `useEffect` deps are `[isOpen, record]`.
- The button reads `'Updating...' : 'Update'`.

**view-modal**
- `if (!record) return null;`.
- The body is `SectionCard` + `SectionTitle` + `InfoRow` from `@/components/shared/inside-view-modal/inside-view-modal` (no barrel; import the full path).
- Two cards: **Basic Information**, then **Audit Information** (Created/Updated date via `formatDate` from `@/utils/number-dates`, and Created/Updated by name).
- **Audit Information is always the last card** (`docs/ai/design-guideline.md` §14). Extra sections go between the two.
- Read-only.

**delete-modal (Deactivate)**
- Props: `{ isOpen, record, isPending, onConfirm, onClose }`, plus `if (!record) return null;`.
- The record name is wrapped in `<span className={d.DeleteDescritionSpan}>`.
- The action is `variant="destructive"`, reading `'Deactivating...' : 'Deactivate'`.

**restore-modal (Activate)**
- The same as delete-modal, with `r.*`, `variant="default"` and `'Activating...' : 'Activate'`.

### 1.4 The list component is pure

- It renders `DataTable` (default export of `@/components/shared/data-table`) and nothing else. **It holds no state and no modals.**
- **Add the `isActiveLabel` transform** when rows carry `isActive`; without it the filter dropdown shows raw `true`/`false`.
  - The status column's `key` is `'isActiveLabel'`, with `searchable: false` and `filterable: true`, rendering a badge.
  - A different status field gets the same treatment: map it to a label and filter on the label column.
- **Row actions** use `lucide-react` icons wrapped as `<Icon icon={X} />` (`src/components/icons/lucide-styles.tsx`), in this order:

  | Action | Icon | `variant` | Extra |
  | --- | --- | --- | --- |
  | View | `Eye` | `outline` | none |
  | Edit | `Edit2` | `outline` | `disabled: (i) => !i.isActive` |
  | Deactivate | `Trash` | `destructive` | `className: 'bg-(--pastel-danger-bg) text-destructive'`, `show: (i) => i.isActive` |
  | Activate | `RefreshCw` | `secondary` | `className: 'bg-(--pastel-warning-bg) text-foreground'`, `show: (i) => !i.isActive` |

  Use pastel tokens only (theme tokens in `src/index.css`), never raw colour classes like `bg-red-400`.
- **Handlers take the whole record, not an id:** `onView/onEdit/onDeactivate/onActivate: (record) => void`.
- **It forwards the six pager props to `DataTable`:** `page`, `pageSize`, `totalCount`, `onPageChange`, `onPageSizeChange`, `isFetching`. **`isLoading` is passed as well.**
  - `isLoading` is the first-load skeleton.
  - `isFetching` dims the rows and disables the pager.
  - Wiring only `isFetching` makes the pager vanish on every Next/Prev.

### 1.5 The parent `index.tsx`

The parent owns the modal state, one `selectedRecord`, the mutations, and **all modals, rendered at the bottom**.

```tsx
const isSaving = createMutation.isPending || updateMutation.isPending;
const isStatusUpdating = deactivateMutation.isPending || activateMutation.isPending;
```

- **It owns the table's page.** By default that is `useUrlPagination()`, and Create / Edit / View go in `?modal=&id=` (§5).
- **Stat cards read server counts, never `records.length`**, because the page holds only 10 rows.
  - Total and active each come from their own one-row query; inactive is the difference.
  - Don't reuse the table query's `totalCount`: it shrinks with the search box.

  ```tsx
  const { data: allRecords } = useXPaged({ page: 1, pageSize: 1 });
  const { data: activeOnly } = useXPaged({ page: 1, pageSize: 1, includeInactive: false });
  ```

- **Every mutation call goes through `tryCatch`** (`src/utils/try-catch.ts`). Never hand-write `try { await …mutateAsync(); showSuccessToast(…) } catch { … }`.
- **Handlers come in pairs:** `handleOpenCreate`/`handleCreate`, `handleOpenEdit`/`handleEdit`, `handleOpenView`, `handleOpenDeactivate`/`handleConfirmDeactivate`, `handleOpenActivate`/`handleConfirmActivate`.
  - Don't collapse them into one `mode` string or a generic modal dispatcher.
- **A load error renders inline** with `role="alert"` and a Retry button (`CLAUDE.md` §3).
- **Keep the `isLoading` / `isFetching` names.** With several GET queries in one component, prefix each: `isLoading: isLoadingPositions`.

### 1.6 Fields and validation

**Every field is an `InputField`** from `@/components/shared` (`src/components/shared/index.ts`). It renders:
- the label
- the required marker (`isRequired`)
- the counter (whenever `maxLength` is set)
- the field error (`errorMessage`)

Use raw `ui/` inputs only when `InputField` can't express the field.

| Field | Pattern |
| --- | --- |
| Code | `<InputField label="Code" isRequired maxLength={32} …>`; `onChange` runs `filterColumnValues` |
| Name | `maxLength={255}`; `onChange` runs `filterNameValues` |
| Description | `fieldType="textarea" rows={5} maxLength={255}` |
| Select / searchable select | `fieldType="select"` / `fieldType="combobox"` with `options` |
| Number | `fieldType="number"` (rejects letters and negatives). For an integer-only field, strip the decimal point in its own `onChange`: `value.replace(/\D/g, '')` |
| Big server-backed list | `RecordPickerField` / `SearchPickerField` (§4) |

- **Code and name inputs filter their text.** Use `filterColumnValues` and `filterNameValues` from `@/utils/text-restrictions` in every form, not only modal CRUD.
- **Validation is `validateXForm` in the module's `*.types.ts`**, with errors shown per field and server field errors from `tryCatch` (`CLAUDE.md` §3 Forms). See `docs/ai/templates/standard-template.md`.
- **A numeric field keeps a string in form state**, because an input's value is always a string. Convert it with `Number(...)` in `toXPayload`.
- **A start date plus an end date always validates the range** (`startDate`/`endDate`, `dateFrom`/`dateTo`, …):
  - Set `min={formData.startDate || undefined}` on the end-date input and `max={formData.endDate || undefined}` on the start-date input.
  - Guard the submit too, because a typed value bypasses `min`/`max`. While `!!start && !!end && end < start`, disable submit and show `End date cannot be earlier than start date.`
  - A filter bar skips the request while the range is invalid and shows the same message.

---

## 2. Server-side list tables

The server pages, searches, sorts and filters, so every result covers the whole data set.

References:
- **Paging and search:** `<reference paged + searched screen>`.
- **Sort, multi-select filters and a keyword endpoint:** `<reference list screen with sort + multi-select filters>`.
- **URL-paged, search plus one filter:** `<reference URL-paged screen>`.

### 2.0 Check the endpoint first

| Piece | Query string sent | Backend contract |
| --- | --- | --- |
| Paging | `page`, `pageSize` | returns `{ items, totalCount }` |
| Search | `searchTerm=abc` (only at 3+ characters) | `LIKE` across the searchable columns, joined by `OR` |
| Multi-select filter | `status=Active,Inactive` (only when non-empty) | comma-split into `IN (...)` |
| Sort | `sortBy=Name&sortDirection=asc` (only when a column is sorted) | `sortBy` checked against an allow-list |
| Inactive rows | `includeInactive=true` | the same call; no `/deleted` route |

What `fetchPage` (`src/api/fetch-page.ts`) does with other shapes:
- **A bare array of one page:** it guesses the total, so the total is approximate. Add `// TODO(backend): <endpoint> should return totalCount in the paged envelope.`
- **Everything, ignoring `page`/`pageSize`:** it slices the array on the client. That is a backend gap; add a `TODO(backend)`.

Any piece the endpoint doesn't support stays client-side on the loaded page, with a `TODO(backend)`. Never fake it across pages by loading every page.

### 2.1 Types, API call, key and query

Build these from `docs/ai/templates/api-template.md`:
- `IXPagedParams` on the ambient `IPaginationParams` + `IActiveFilter`.
- `getXPaged` on `fetchPage`, sending each field only when it is set.
- `paged` nested under `lists()`.
- `useXPaged` spreading `pagedQueryOptions` (`src/api/paged-query-options.ts`).

Search, sort and filters need no key change, because `paged(params)` puts every param in the key.

### 2.2 Parent: paging and search

| Piece | Import | Job |
| --- | --- | --- |
| `useUrlPagination(pageKey?, sizeKey?)` | `@/hooks/use-url-pagination` | Page and size in `?page=` / `?pageSize=`, **the default**. No `resetDeps`; reset the page in the handlers |
| `useTablePagination(resetDeps?)` | `@/components/shared/data-table` | The same shape in local state, for a screen with nothing worth linking to |
| `useSearchTerm(onSearch?)` | `@/hooks/use-search-term` | Returns `searchTerm` (typed), `debouncedTerm` (to send), `isDebouncing`, `handleSearch`. Sends only 3+ characters, 400 ms after typing stops |
| `MIN_SEARCH_LENGTH` / `SEARCH_DEBOUNCE_MS` | `@/constants` (`src/constants/search.ts`) | `3` / `400`. Never a per-page constant |

```tsx
const { page, pageSize, setPage, setPageSize, params } = useUrlPagination();
const { searchTerm, debouncedTerm, isDebouncing, handleSearch } = useSearchTerm(() => {
  if (page !== 1) setPage(1); // avoids a history entry per keystroke
});
const { data, isLoading, isFetching } = useXPaged({ ...params, searchTerm: debouncedTerm });
const isSearching = isDebouncing || (isFetching && !!debouncedTerm);
```

- **Send `debouncedTerm`, never `searchTerm`.**
- **Compute `isSearching` in the parent**, and never hand-write search state (no `useState` + `setTimeout` debounce).
- **Other narrowing values reset the page too.**
  - Local state: put them in `resetDeps`.
  - URL-paged: clear the page in the same call, e.g. `updateSearchParams({ office: String(id), page: null })`.
- **If the endpoint can't search**, let `DataTable` search the loaded page (keep `searchFields`, no `serverSearch`), and add `// TODO(backend): <endpoint> should accept searchTerm.`

### 2.3 List props

- **Required:** `serverSearch` (else the table blanks to "No records match" on the first keystroke).
- **Forbidden:** `searchFields` on a server-searched list.
- **The six pager props plus `isLoading` are all required.**
- The placeholder names what is searched and the minimum: `"Search by code or name (min. 3 characters)"`.

### 2.4 Sort and filter

The parent owns `sort` (`TableSort`) and `filters` (`TableFilters`), sends them with the query, and resets the page in `handleSortChange` / `handleFiltersChange` (or via `resetDeps`).

```tsx
// Table column key → backend sortBy column.
const SORT_FIELDS: Record<string, string> = { code: 'Code', name: 'Name' };
```

- Mark a column `sortable` only when `SORT_FIELDS` has an entry for its key; a missing key isn't sent.
- Stat cards ignore search, sort and filters.

### 2.5 Filter options

Filter checkboxes must list **every** possible value, never the values on the loaded page.

| Values | Source |
| --- | --- |
| A small fixed set (statuses, Yes/No) | A constant: `const STATUS_OPTIONS = ['Active', 'Inactive'];` |
| Many (organizations, locations, positions, people) | A server-searched list inside the popover via `renderFilter`, built on the module's picker query. Reference: `<XFilterList>` in the owning module's `_components/picker/` |

- **Don't fill filter options from a whole-table lookup** (`useX` on `fetchAllPages`). That is a new `fetchAllPages` caller; existing ones are debt, don't copy them.
- **If the endpoint filters by id but the column shows names**, map the selected name back to its id before sending.
- **If the endpoint takes only one value**, keep the latest checked option in the handler and say so in a short comment.

### 2.6 What `DataTable` does in server mode

- **Controlled mode:** passing `page` + `totalCount` + `onPageChange` makes `data` exactly one page. The pager stays mounted (dimmed) while fetching, and the Show rows dropdown offers 5 / 10 / 30 / 50 / 100 (10 by default, 100 maximum).
- **Server mode:** passing `onSortChange` and/or `onFiltersChange` stops it sorting and filtering locally; it reports changes up instead.
- **Sort:** a header click cycles asc → desc → none; "none" sends `field: undefined`.
- **`onFilterOpen(columnKey)`** fires when a filter popover opens. That is the hook for loading its options on demand.
- `filterOptions` replaces the page-derived values; `renderFilter(selected, onChange)` replaces the whole list.

### 2.7 Keyword-only endpoints

When the backend has a separate keyword route (for example `/<Service>/<resource>/search/keyword?q=`):
- Send the debounced term there as `q`.
- Use the paged endpoint when nothing is typed.
- Sort and filters apply only to the paged endpoint. Say so in the placeholder or a `TODO(backend)`.

---

## 3. Load on demand

A page fetches only what is on screen when it opens: the table page and the stat-card counts. Everything else waits behind TanStack Query's `enabled` flag:
- filter options
- modal options
- a record's detail
- a hidden tab

Once loaded, the result stays in the cache.

| What | How |
| --- | --- |
| Lookup hook | Takes `enabled = true` as its last argument, so existing callers keep working |
| Detail by id | Disabled by an empty id (`enabled: !!id`): `useXById(isEditOpen \|\| isViewOpen ? modalId : '')`. Skip it if the row already carries every field the modal shows |
| Filter options | `onFilterOpen` flips a per-lookup boolean in the parent; the column shows `filterOptionsLoading`. Never set the flag back to `false` |
| Modal options | Pass the modal's open flag as `enabled`, or mount the modal only while open (`{isCreateOpen && <XCreateModal … />}`) |
| Tabs and collapsed sections | Pass visibility as `enabled`, or give the tab its own component; leave it enabled after the first visit |
| Pickers | Nothing extra: `RecordPickerField` / `SearchPickerField` fetch only when opened |

What always loads up front:
- the table page and the stat cards
- the record a detail screen is about
- anything that decides what the page shows before any click

Every on-demand query shows its loading state; never an empty dropdown that fills in silently.

---

## 4. SearchPicker: a searchable dropdown with All / Recent

This is the standard dropdown for picking one record from a server list too big to load in full. For a short fixed list, use `InputField fieldType="select"` / `"combobox"`.

What the user sees (built into `SearchPickerField`, `src/components/shared/search-picker/index.tsx`):
- The first 10 active records (**All**), fetched only when the dropdown opens.
- An **All / Recent** toggle; Recent shows the user's last 5 picks.
- Search at 3+ characters, 400 ms after typing stops.
- **Show more results** to load the next 10.
- **Retry** on an error.

| Piece | Where |
| --- | --- |
| `SearchPickerField` | `src/components/shared/search-picker/index.tsx` |
| `RecordPickerField` (records with `id` / `name` / `code`) | `@/components/shared` (`src/components/shared/index.ts`) |
| `useXPickerSearch(term, enabled, filter?)` | the module's `.queries.ts`: a `useInfiniteQuery` spreading `pickerQueryOptions` (`src/api/picker-query-options.ts`), `PICKER_PAGE_SIZE`, `includeInactive: false`, `searchTerm: term \|\| undefined`, `enabled` passed through |
| `pickerSearch` key | under `lists()`, including the term and any filter |
| `PICKER_PAGE_SIZE` / `PICKER_RECENT_LIMIT` | `src/constants/search.ts` (`10` / `5`) |
| `useRecentOptions` | `src/hooks/use-recent-options.ts`: per-user recents in `localStorage` |

- **Plain records use `RecordPickerField` directly.**
  - Pass `selectedOption` in Edit / Copy, so the saved value shows its label before the list loads.
  - Live example: the Deduction Type modals.
- **Write a dedicated wrapper only for real extra logic:** a parent filter (`searchFilter`), hidden records (`isOptionShown`), a saved id that isn't loaded, or a custom row.
  - Reference: `<XPickerField>` in the owning module's `_components/picker/index.tsx`.
  - It lives in the owning module's `_components/`, not `src/components/shared/`.
  - `toOption` / `getLabel` / `renderOption` sit at module level; `isOptionShown` goes in `useCallback`.
- **If the endpoint can't search**, don't build a picker on a full-list load. Add a `TODO(backend)` and use a plain select until the endpoint supports search.
- **Recent picks and personal data:** a `RECENT_X` key in `STORAGE_KEYS` (`<app>_recent_` prefix, `src/constants/storage-keys.ts`) is allowed for **reference records only** (banks, locations, positions, codes, …).
  - **Never add one for a picker of people** (users, customers, staff). Leave `recentKey` out, because the picks are personal names held in browser storage.
  - Existing person-picker recents are debt. List them in the risk register; don't copy them.

---

## 5. URL state and page folders

### 5.1 Page folders follow the sidebar tree

A screen's folder under `src/pages/modules/` follows the module tree in the database (`<modules table>` → `<submodules table>`):

```
src/pages/modules/<group>/<module>/<submodule>/
```

- **The URL does not follow the folders.** It stays the flat slug of the screen's label (`CLAUDE.md` §4).
- **The group comes from the module code's prefix** (`src/constants/module-groups.ts`):

  | Prefix | Group folder |
  | --- | --- |
  | `<PFX-A>` | `<group-a>/` |
  | `<PFX-B>` | `<group-b>/` |

- **Name each level as the label in kebab-case.** Drop `&`, `(` and `)`; turn `/` and spaces into `-`. For example, `Billing Setup & Configurations` → `billing-setup-configurations`.
- **Don't repeat the group's own name** when a module has it: `billing/invoice-types/`, not `billing/billing/invoice-types/`.
- **Tabs and sub-screens go inside their screen's folder.**
- **A screen that isn't built yet gets no folder.** Map its route to `Pages.UnderConstruction`.
- **Moving a screen:**
  1. Use `git mv`.
  2. Rewrite its absolute imports.
  3. Update its lazy export and `MODULE_ROUTE_MAP` entry.
  4. Never change the URL; an old URL goes in `legacy-routes.ts`.
- Older screens may still sit outside the group folders. Don't move them unless the story asks.

### 5.2 Modals live in the URL: `?modal=…&id=…`

This is the default for Create / Edit / View on a list screen.

- **The format:** `?modal=create`, `?modal=view&id=12`, `?modal=edit&id=12`.
- **Open flags are derived from the URL:** `const isEditOpen = modal === 'edit';`. The record resolves by id through the detail query (the row may be on another page). The modal's `if (!record) return null;` covers a stale id.
- **Open and close with `useUpdateSearchParams`** (`src/hooks/use-update-search-params.ts`). It changes only the keys you pass:
  - `updateSearchParams({ modal: 'edit', id: String(record.id) })`
  - `updateSearchParams({ modal: null, id: null })`
  - **Never `setSearchParams({})`**, which wipes every other param.
- **Only one `modal` param exists per URL.** When a parent and a tab share a URL, give the tab's modals distinct names (`create-work-day`).
- **Confirmation modals stay local state** (Deactivate / Activate / Remove).
- A screen with nothing worth linking to may use plain `useState` booleans instead.

### 5.3 View state and pagination

- **Toggles and selections go in the query string**, with defaults left out: `?view=list`, `?calendar=<id>`. Write `null` to remove a key.
- **`useUrlPagination()`** keeps `?page=` / `?pageSize=`.
  - Page size accepts only 5 / 10 / 30 / 50 / 100; page 1 and size 10 aren't written to the URL.
  - Modal pagers use their own keys: `useUrlPagination('modalPage', 'modalPageSize')`.
- **Detail screens fetch their record by id** (`detail: (id) => [...xKeys.all, 'detail', id]`). Don't pass the record from list state: a deep link has none.
- **Build links with a path helper**, never string concatenation in components.
- **Read params with `useModuleRouteParams()`** (`src/routes/module-route-params.tsx`), not `useParams`.
- **`Layout` renders the breadcrumb** from the sidebar tree. A sub-screen passes `trail` and `onReturn`; a page outside the sidebar passes `title`. Render one `Layout` per screen.
