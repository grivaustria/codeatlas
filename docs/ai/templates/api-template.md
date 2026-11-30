# API template: a new API module

Copy-paste baseline for a new `src/api/<group>/<module>/` folder: the 5-file split, the barrel, and the server-paged read with search, sort and filters. Rules behind it: `CLAUDE.md` §3–§5 and `docs/ai/05-recipes.md` §2.

> Measured on `<branch>` @ <short-sha>, <YYYY-MM-DD>. Owner: <role>. Update when: the shared client, `DataTable`, the picker or the module pattern changes. Treat it as claims to verify (`CLAUDE.md` §9).

**Reference implementation:** `<reference API module>`. Copy it and rename, but **never copy a whole-table loader** (`getAllX` on `fetchAllPages`): new code must not load whole tables. Copy the picker query instead (`useInfiniteQuery`).

Placeholders: **`X`** = the entity in PascalCase (`Bank`), **`x`** = the module folder and file prefix (`banks`), **`XRecord`** = the record type, named after the ERD/schema table the records come from when there is one (check `docs/ai/erd/`).

```
src/api/<group>/<module>/
├── index.ts            ← barrel
├── x.types.ts
├── x.keys.ts
├── x.api.ts
├── x.queries.ts
└── x.mutations.ts
```

## Step 0: the endpoint path

```ts
// src/constants/endpoints.ts: add to the group whose service prefix the route uses.
export const SERVICE_ENDPOINTS = {
  // …
  x: '/<Service>/x',
};
```

Never a hardcoded path inside `.api.ts`. The service prefix (`/<ServiceA>/`, `/<ServiceB>/`, …) is what routes the call through `vite/proxy.ts`. Import it as `@/constants/endpoints` (not through the `@/constants` barrel).

## `x.types.ts`

```ts
// The record as the API returns it. AuditFields is ambient (src/types/audit/audit.d.ts):
// createdUserName, updatedUserName, createdDate, updatedDate, isActive.
export type XRecord = {
  id: string | number;
  organizationId: string | number;
  organizationName?: string;
  code: string;
  name: string;
  description?: string;
} & AuditFields;

export type XListResponse = IPagedResponse<XRecord>;

export type XMessageResponse = {
  message: string;
};

// Multi-select column filters are string[]; they go out comma-joined.
export type IXPagedParams = IPaginationParams &
  IActiveFilter & {
    searchTerm?: string;
    statuses?: string[];
    organizations?: string[];
    sortBy?: string;
    sortDirection?: 'asc' | 'desc';
  };

export type IXCreateRequest = {
  organizationId: number;
  code: string;
  name: string;
  description?: string;
};

export type IXUpdateRequest = Partial<IXCreateRequest>;

// Form state is all strings: an input value is always a string, and a raw
// number can't represent an empty field.
export type IXFormState = {
  organizationId: string;
  code: string;
  name: string;
  description: string;
};

export type IXFormErrors = Partial<Record<keyof IXFormState, string>>;

export const getInitialXFormData = (): IXFormState => ({
  organizationId: '',
  code: '',
  name: '',
  description: '',
});

export const validateXForm = (form: IXFormState): IXFormErrors => {
  const errors: IXFormErrors = {};
  if (!form.organizationId) errors.organizationId = 'Organization is required.';
  if (!form.code.trim()) errors.code = 'Code is required.';
  if (!form.name.trim()) errors.name = 'Name is required.';
  return errors;
};

export const toXPayload = (form: IXFormState): IXCreateRequest => ({
  organizationId: Number(form.organizationId),
  code: form.code.trim(),
  name: form.name.trim(),
  description: form.description.trim(),
});
```

- `validateXForm` and `toXPayload` live here, beside the types (`CLAUDE.md` §3 Forms). Live example: `<a module that already has validateXForm>`.
- `IPaginationParams`, `IActiveFilter` and `IPagedResponse` are ambient in `src/types/api.d.ts`; `AuditFields` in `src/types/audit/audit.d.ts`; `ApiBodyResponse` in `<path to its global .d.ts>`. None need importing.
- Use `type`, never `interface` (ESLint warns).

## `x.keys.ts`

```ts
import { IXPagedParams } from './x.types';

export const xKeys = {
  all: ['x'] as const,
  lists: () => [...xKeys.all, 'list'] as const,
  paged: (params?: IXPagedParams) => [...xKeys.lists(), 'paged', params ?? {}] as const,
  pickerSearch: (term: string) => [...xKeys.lists(), 'picker', term] as const,
  details: () => [...xKeys.all, 'detail'] as const,
  detail: (id: string | number) => [...xKeys.details(), id] as const,
};
```

`paged` and `pickerSearch` sit under `lists()`, so the mutations' `invalidateQueries({ queryKey: xKeys.all })` already refreshes every page and every dropdown.

## `x.api.ts`

```ts
import { apiClient } from '@/api/client';
import { unwrap } from '@/api/unwrap';
import { fetchPage, DEFAULT_PAGE_SIZE } from '@/api/fetch-page';
import { SERVICE_ENDPOINTS } from '@/constants/endpoints';
import { IXCreateRequest, IXPagedParams, IXUpdateRequest, XRecord, XListResponse, XMessageResponse } from './x.types';

const X_API = SERVICE_ENDPOINTS.x;

// Each field is sent only when it's set, so an untouched filter adds nothing to the URL.
const buildPagedParams = (filters: Omit<IXPagedParams, 'page' | 'pageSize' | 'includeInactive'>) => {
  const params: Record<string, string> = {};
  if (filters.searchTerm?.trim()) params.searchTerm = filters.searchTerm.trim();
  if (filters.statuses && filters.statuses.length > 0) params.status = filters.statuses.join(',');
  if (filters.organizations && filters.organizations.length > 0) params.organizationName = filters.organizations.join(',');
  if (filters.sortBy) {
    params.sortBy = filters.sortBy;
    params.sortDirection = filters.sortDirection ?? 'asc';
  }
  return params;
};

export const getXPaged = (filters?: IXPagedParams): Promise<XListResponse> => {
  const { page = 1, pageSize = DEFAULT_PAGE_SIZE, includeInactive = true, ...rest } = filters ?? {};
  const params = buildPagedParams(rest);

  return fetchPage<XRecord>(
    async (p, ps) => {
      const res = await apiClient.get<ApiBodyResponse<XListResponse>>(X_API, {
        params: { ...params, includeInactive, page: p, pageSize: ps },
      });
      return unwrap(res);
    },
    page,
    pageSize,
    X_API,
  );
};

export const getX = async (id: string | number): Promise<XRecord> => {
  const response = await apiClient.get<ApiBodyResponse<XRecord>>(`${X_API}/${id}`);
  return unwrap(response);
};

export const createX = async (payload: IXCreateRequest): Promise<XRecord> => {
  const response = await apiClient.post<ApiBodyResponse<XRecord>>(X_API, payload);
  return unwrap(response);
};

export const updateX = async (id: string | number, payload: IXUpdateRequest): Promise<XMessageResponse> => {
  const response = await apiClient.put<ApiBodyResponse<XMessageResponse>>(`${X_API}/${id}`, payload);
  return unwrap(response);
};

export const deleteX = async (id: string | number): Promise<XMessageResponse> => {
  const response = await apiClient.delete<ApiBodyResponse<XMessageResponse>>(`${X_API}/${id}`);
  return unwrap(response);
};

export const restoreX = async (id: string | number): Promise<XMessageResponse> => {
  const response = await apiClient.patch<ApiBodyResponse<XMessageResponse>>(`${X_API}/restore/${id}`);
  return unwrap(response);
};
```

- **No `getAllX` on `fetchAllPages`.** Dropdowns use `useXPickerSearch` below; a small fixed set (statuses) is a constant. If the endpoint has no paging or search, add `// TODO(backend): <endpoint> should accept page/pageSize/searchTerm.` and ask for it.
- `DEFAULT_PAGE_SIZE` (10) and `fetchPage` come from `src/api/fetch-page.ts`.
- `includeInactive = true` by default: inactive rows come from the same call, never a separate `/deleted` fetch.
- When the API returns rows in another shape, add a `toXRecord(raw)` mapper here and run `result.items.map(toXRecord)`. Let it fall back to `createdUserName` / `updatedUserName` (both casings) before `createdByUserId` / `updatedByUserId`, or the View modal's "Created By" renders empty.

## `x.queries.ts`

```ts
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { pagedQueryOptions } from '@/api/paged-query-options';
import { pickerQueryOptions } from '@/api/picker-query-options';
import { PICKER_PAGE_SIZE } from '@/constants';
import { xKeys } from './x.keys';
import { getX, getXPaged } from './x.api';
import { IXPagedParams } from './x.types';

// The list table: one page; the previous rows stay on screen while the next loads.
export const useXPaged = (params?: IXPagedParams) =>
  useQuery({
    queryKey: xKeys.paged(params),
    queryFn: () => getXPaged(params),
    ...pagedQueryOptions,
  });

// Disabled by an empty id, so a closed modal sends nothing.
export const useXById = (id: string | number) =>
  useQuery({
    queryKey: xKeys.detail(id),
    queryFn: () => getX(id),
    enabled: !!id,
  });

// Searchable dropdown: active records, narrowed by the typed term.
export const useXPickerSearch = (term: string, enabled: boolean) =>
  useInfiniteQuery({
    queryKey: xKeys.pickerSearch(term),
    queryFn: ({ pageParam }) => getXPaged({ page: pageParam, pageSize: PICKER_PAGE_SIZE, includeInactive: false, searchTerm: term || undefined }),
    enabled,
    ...pickerQueryOptions,
  });
```

- `pagedQueryOptions` (`src/api/paged-query-options.ts`): `keepPreviousData`, visited pages cached 5 minutes. Don't override it per hook.
- `pickerQueryOptions` (`src/api/picker-query-options.ts`); `PICKER_PAGE_SIZE` from `src/constants/search.ts`.
- The picker signature is fixed, `(term, enabled, filter?)`, and `enabled` must be passed through, or the query fires on page load.

## `x.mutations.ts`

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createX, deleteX, restoreX, updateX } from './x.api';
import { xKeys } from './x.keys';
import { IXUpdateRequest } from './x.types';

export const useCreateX = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createX,
    onSuccess: () => qc.invalidateQueries({ queryKey: xKeys.all }),
  });
};

export const useUpdateX = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string | number; payload: IXUpdateRequest }) => updateX(vars.id, vars.payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: xKeys.all }),
  });
};

export const useDeleteX = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => deleteX(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: xKeys.all }),
  });
};

export const useRestoreX = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => restoreX(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: xKeys.all }),
  });
};
```

## `index.ts`

```ts
export * from './x.api';
export * from './x.keys';
export * from './x.mutations';
export * from './x.queries';
export * from './x.types';
```

**Don't skip the barrel.** 18 API folders that have a `*.keys.ts` have no `index.ts` today.

<details><summary>How measured</summary>

```powershell
git ls-files 'src/api/**' | % { Split-Path $_ -Parent } | Sort-Object -Unique | ? { (git ls-files "$_/*.keys.ts").Count -gt 0 -and -not (Test-Path "$_/index.ts") }   # 18
```
</details>

## Naming inside the module

- The **record** type is named after the ERD table it mirrors (`BankRecord`, `XRecord`). With no table behind it, use `IXRecord`. Don't rename table-backed types to match UI labels.
- **Every other type keeps the `I` prefix** (`IXPagedParams`, `IXCreateRequest`, `IXFormState`, `IXFormErrors`). All are `type` aliases.
- Functions are `getX…` / `createX` / `updateX` / `deleteX` / `restoreX`; hooks are `useX…`; the key factory is `xKeys`.
