# Standard template: a list screen with modals

Copy-paste baseline for a list screen: stat cards, a `DataTable` with server-side paging, search, sort and filters, and Create / Edit / View / Deactivate / Activate modals. It assumes the API module from `docs/ai/templates/api-template.md` exists. Rules and reasoning: `docs/ai/05-recipes.md`.

> Measured on `<branch>` @ <short-sha>, <YYYY-MM-DD>. Owner: <role>. Update when: the shared client, `DataTable`, the picker or the module pattern changes. Treat it as claims to verify (`CLAUDE.md` §9).

**Reference implementation:** `<reference list screen>`. Copy it and rename, but **not** these kinds of parts:
- **A filter fed by a whole-table load** (`useXs` → `fetchAllPages`). New code doesn't load whole tables. Use a constant or a searched filter (`05-recipes.md` §2.5).
- **Forms that validate with `isRequired` only.** New forms add `validateXForm` and inline field errors, as below (`CLAUDE.md` §3 Forms).

```
<screen-folder>/                   ← src/pages/modules/<group>/<module>/<submodule>/
├── index.tsx                      ← parent: state, queries, mutations, ALL modals
└── _components/
    ├── x-list.tsx                 ← pure list, no state
    └── modals/
        ├── create-modal.tsx
        ├── edit-modal.tsx
        ├── view-modal.tsx
        ├── delete-modal.tsx       ← Deactivate
        └── restore-modal.tsx      ← Activate
```

Take the subset the screen needs. A feature without a status toggle drops `delete-modal` / `restore-modal` and their flags. Keep the file names and prop contracts. Keep each file at 500 lines or fewer.

## `index.tsx`: the parent

**The page and the Create / Edit / View modals live in the URL**, so a refresh, a shared link and the Back button all land in the same place. Confirmation modals (Deactivate / Activate) stay local state.

```tsx
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Layout } from '@/components';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/ui/stat-card';
import { Archive, CheckCircle2, Database } from 'lucide-react';
import { type TableFilters, type TableSort } from '@/components/shared/data-table';
import { useUrlPagination } from '@/hooks/use-url-pagination';
import { useUpdateSearchParams } from '@/hooks/use-update-search-params';
import { useSearchTerm } from '@/hooks/use-search-term';
import { tryCatch } from '@/utils/try-catch';
import { type XRecord, type IXCreateRequest, useCreateX, useDeleteX, useRestoreX, useUpdateX, useXById, useXPaged } from '@/api/<group>/<module>';

import XList from './_components/x-list';
import XCreateModal from './_components/modals/create-modal';
import XEditModal from './_components/modals/edit-modal';
import XViewModal from './_components/modals/view-modal';
import XDeactivateModal from './_components/modals/delete-modal';
import XActivateModal from './_components/modals/restore-modal';

// Table column key → the column name the backend sorts by.
const SORT_FIELDS: Record<string, string> = { code: 'code', name: 'name' };
const STATUS_OPTIONS = ['Active', 'Inactive'];

const XPage = () => {
  // Table state: page and page size live in ?page= / ?pageSize=. No resetDeps,
  // so every narrowing change resets the page in its own handler.
  const { page, pageSize, setPage, setPageSize, params } = useUrlPagination();

  const [sort, setSort] = useState<TableSort>({ direction: 'asc' });
  const [filters, setFilters] = useState<TableFilters>({});

  // The page !== 1 check avoids a history entry per keystroke.
  const { searchTerm, debouncedTerm, isDebouncing, handleSearch } = useSearchTerm(() => {
    if (page !== 1) setPage(1);
  });

  const handleSortChange = (value: TableSort) => {
    setSort(value);
    if (page !== 1) setPage(1);
  };

  const handleFiltersChange = (value: TableFilters) => {
    setFilters(value);
    if (page !== 1) setPage(1);
  };

  const { data, isLoading, isFetching, error, refetch } = useXPaged({
    ...params,
    searchTerm: debouncedTerm,
    statuses: filters.isActiveLabel,
    sortBy: sort.field ? SORT_FIELDS[sort.field] : undefined,
    sortDirection: sort.direction,
  });

  const records = useMemo(() => data?.items ?? [], [data]);
  const totalCount = data?.totalCount ?? 0;
  const isSearching = isDebouncing || (isFetching && !!debouncedTerm);
  const isFiltered = Object.values(filters).some((values) => values.length > 0);

  // Stat cards: one-row queries, only their totalCount is read, so the cards
  // ignore the search box and the filters. Never records.length (the page holds 10 rows).
  const { data: allRecords } = useXPaged({ page: 1, pageSize: 1 });
  const { data: activeOnly } = useXPaged({ page: 1, pageSize: 1, includeInactive: false });

  const stats = useMemo(() => {
    const total = allRecords?.totalCount ?? 0;
    const active = activeOnly?.totalCount ?? 0;
    return { totalCount: total, activeCount: active, inactiveCount: Math.max(0, total - active) };
  }, [allRecords, activeOnly]);

  // Modals: Create / Edit / View open flags come from the URL.
  const [searchParams] = useSearchParams();
  const updateSearchParams = useUpdateSearchParams();
  const modal = searchParams.get('modal');
  const modalId = searchParams.get('id') ?? '';

  const isCreateOpen = modal === 'create';
  const isEditOpen = modal === 'edit';
  const isViewOpen = modal === 'view';

  // The row may be on another page, so the modal reads its record by id.
  const { data: modalRecord } = useXById(isEditOpen || isViewOpen ? modalId : '');

  // Confirmations stay local state.
  const [selectedRecord, setSelectedRecord] = useState<XRecord | null>(null);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);
  const [isActivateOpen, setIsActivateOpen] = useState(false);

  const createMutation = useCreateX();
  const updateMutation = useUpdateX();
  const deactivateMutation = useDeleteX();
  const activateMutation = useRestoreX();

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isStatusUpdating = deactivateMutation.isPending || activateMutation.isPending;

  // updateSearchParams changes only the keys passed and keeps the rest.
  // Never setSearchParams({}), which wipes page and every other param.
  const handleOpenCreate = () => updateSearchParams({ modal: 'create', id: null });
  const handleOpenEdit = (record: XRecord) => updateSearchParams({ modal: 'edit', id: String(record.id) });
  const handleOpenView = (record: XRecord) => updateSearchParams({ modal: 'view', id: String(record.id) });
  const closeModal = () => updateSearchParams({ modal: null, id: null });

  // tryCatch returns server field errors (fieldHints) so the modal can show them inline.
  const handleCreate = (payload: IXCreateRequest) =>
    tryCatch(() => createMutation.mutateAsync(payload), {
      success: 'X created successfully.',
      error: 'Failed to create X.',
      fieldHints: { code: [/code/i], name: [/name/i] },
      onSuccess: closeModal,
    });

  const handleEdit = async (payload: IXCreateRequest) => {
    if (!modalRecord) return {};
    return tryCatch(() => updateMutation.mutateAsync({ id: modalRecord.id, payload }), {
      success: 'X updated successfully.',
      error: 'Failed to update X.',
      fieldHints: { code: [/code/i], name: [/name/i] },
      onSuccess: closeModal,
    });
  };

  const handleOpenDeactivate = (record: XRecord) => {
    setSelectedRecord(record);
    setIsDeactivateOpen(true);
  };

  const handleConfirmDeactivate = async () => {
    if (!selectedRecord) return;
    await tryCatch(() => deactivateMutation.mutateAsync(selectedRecord.id), {
      success: 'X deactivated successfully.',
      error: 'Failed to deactivate X.',
      onSuccess: () => {
        setIsDeactivateOpen(false);
        setSelectedRecord(null);
      },
    });
  };

  const handleOpenActivate = (record: XRecord) => {
    setSelectedRecord(record);
    setIsActivateOpen(true);
  };

  const handleConfirmActivate = async () => {
    if (!selectedRecord) return;
    await tryCatch(() => activateMutation.mutateAsync(selectedRecord.id), {
      success: 'X activated successfully.',
      error: 'Failed to activate X.',
      onSuccess: () => {
        setIsActivateOpen(false);
        setSelectedRecord(null);
      },
    });
  };

  return (
    <Layout ariaLabel="X Module">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard icon={Database} label="Total X" value={stats.totalCount} />
        <StatCard icon={CheckCircle2} label="Active X" value={stats.activeCount} />
        <StatCard icon={Archive} label="Inactive X" value={stats.inactiveCount} />
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-(--pastel-danger-bg) p-4 text-sm text-destructive">
          <span>{error instanceof Error ? error.message : 'Failed to load X.'}</span>
          <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
            Retry
          </Button>
        </div>
      )}

      <XList
        records={records}
        searchTerm={searchTerm}
        setSearchTerm={handleSearch}
        isSearching={isSearching}
        isFiltered={isFiltered}
        sort={sort}
        onSortChange={handleSortChange}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        statusOptions={STATUS_OPTIONS}
        isLoading={isLoading}
        isFetching={isFetching}
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        onAdd={handleOpenCreate}
        onView={handleOpenView}
        onEdit={handleOpenEdit}
        onDeactivate={handleOpenDeactivate}
        onActivate={handleOpenActivate}
      />

      {/* Mounted only while open, so a modal's own lookups don't run on page load. */}
      {isCreateOpen && <XCreateModal isOpen={isCreateOpen} onClose={closeModal} onSave={handleCreate} isSaving={isSaving} />}

      {isEditOpen && <XEditModal isOpen={isEditOpen} record={modalRecord ?? null} onClose={closeModal} onSave={handleEdit} isSaving={isSaving} />}

      {isViewOpen && <XViewModal isOpen={isViewOpen} record={modalRecord ?? null} onClose={closeModal} />}

      <XDeactivateModal
        isOpen={isDeactivateOpen}
        record={selectedRecord}
        isPending={isStatusUpdating}
        onConfirm={handleConfirmDeactivate}
        onClose={() => {
          setIsDeactivateOpen(false);
          setSelectedRecord(null);
        }}
      />

      <XActivateModal
        isOpen={isActivateOpen}
        record={selectedRecord}
        isPending={isStatusUpdating}
        onConfirm={handleConfirmActivate}
        onClose={() => {
          setIsActivateOpen(false);
          setSelectedRecord(null);
        }}
      />
    </Layout>
  );
};

export default XPage;
```

- `fieldHints` maps a server error to a form field: `IFieldHints = Record<string, RegExp[]>` (`src/api/field-errors.ts`). A server `errors` entry whose key matches the field wins; otherwise the first field whose pattern matches the error message gets it.
- Keep the `isLoading` / `isFetching` names. When one component runs several GET queries, rename each with an `isLoading` prefix: `isLoading: isLoadingPositions`.

## `_components/x-list.tsx`: the pure list

```tsx
import { useMemo } from 'react';
import DataTable, { type ActionDef, type ColumnDef, type TableFilters, type TableSort } from '@/components/shared/data-table';
import { Edit2, Eye, RefreshCw, Trash } from 'lucide-react';
import { Icon } from '@/components/icons/lucide-styles';
import { StatusBadge } from '@/components/ui/badge';
import type { XRecord } from '@/api/<group>/<module>';

type IXListProps = {
  records: XRecord[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  isSearching?: boolean;
  isFiltered?: boolean;
  sort: TableSort;
  onSortChange: (sort: TableSort) => void;
  filters: TableFilters;
  onFiltersChange: (filters: TableFilters) => void;
  statusOptions: string[];
  isLoading?: boolean;
  isFetching?: boolean;
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onAdd: () => void;
  onView: (record: XRecord) => void;
  onEdit: (record: XRecord) => void;
  onDeactivate: (record: XRecord) => void;
  onActivate: (record: XRecord) => void;
};

// Without isActiveLabel the status filter would show raw true/false.
type IXTableRow = XRecord & { isActiveLabel: string };

const XList = ({
  records,
  searchTerm,
  setSearchTerm,
  isSearching,
  isFiltered,
  sort,
  onSortChange,
  filters,
  onFiltersChange,
  statusOptions,
  isLoading,
  isFetching,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  onAdd,
  onView,
  onEdit,
  onDeactivate,
  onActivate,
}: IXListProps) => {
  const tableData = useMemo<IXTableRow[]>(() => records.map((record) => ({ ...record, isActiveLabel: record.isActive ? 'Active' : 'Inactive' })), [records]);

  // Mark a column sortable only when SORT_FIELDS has an entry for its key.
  const columns: ColumnDef<IXTableRow>[] = [
    { key: 'code', label: 'CODE', sortable: true },
    { key: 'name', label: 'NAME', sortable: true },
    { key: 'organizationName', label: 'ORGANIZATION', render: (item) => item.organizationName || '—' },
    {
      key: 'isActiveLabel',
      label: 'STATUS',
      searchable: false,
      filterable: true,
      filterOptions: statusOptions,
      render: (item) => (
        <StatusBadge tone={item.isActive ? 'success' : 'neutral'} size="sm">
          {item.isActiveLabel}
        </StatusBadge>
      ),
    },
  ];

  const actions: ActionDef<IXTableRow>[] = [
    { icon: <Icon icon={Eye} />, onClick: onView, variant: 'outline', size: 'icon', title: 'View' },
    { icon: <Icon icon={Edit2} />, onClick: onEdit, variant: 'outline', size: 'icon', title: 'Edit', disabled: (item) => !item.isActive },
    {
      icon: <Icon icon={Trash} />,
      onClick: onDeactivate,
      variant: 'destructive',
      size: 'icon',
      title: 'Deactivate',
      className: 'bg-(--pastel-danger-bg) text-destructive',
      show: (item) => !!item.isActive,
    },
    {
      icon: <Icon icon={RefreshCw} />,
      onClick: onActivate,
      variant: 'secondary',
      size: 'icon',
      title: 'Activate',
      className: 'bg-(--pastel-warning-bg) text-foreground',
      show: (item) => !item.isActive,
    },
  ];

  return (
    <DataTable<IXTableRow>
      data={tableData}
      columns={columns}
      rowActions={actions}
      searchTerm={searchTerm}
      setSearchTerm={setSearchTerm}
      searchPlaceholder="Search by code or name (min. 3 characters)"
      serverSearch
      isSearching={isSearching}
      sort={sort}
      onSortChange={onSortChange}
      filters={filters}
      onFiltersChange={onFiltersChange}
      isLoading={isLoading}
      isFetching={isFetching}
      page={page}
      pageSize={pageSize}
      totalCount={totalCount}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      onAdd={onAdd}
      addButtonLabel="Create"
      emptyMessage={searchTerm || isFiltered ? 'No X match your search or filters.' : 'No X found.'}
    />
  );
};

export default XList;
```

- `page` + `totalCount` + `onPageChange` put `DataTable` in controlled mode (`data` is exactly one page). `onSortChange` / `onFiltersChange` put it in server mode. `serverSearch` stops it from re-filtering the loaded page by the typed text. No `searchFields` on a server-searched list.
- **`isLoading` and `isFetching` are both required.** Wiring only `isFetching` makes the pager vanish on every Next/Prev.
- A column filter with many values (organizations, locations, positions) uses a searched filter through `renderFilter` and `onFilterOpen` (`05-recipes.md` §2.5), never options built from the loaded page and never a whole-table lookup.

## `_components/modals/create-modal.tsx`

```tsx
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { InputField } from '@/components/shared';
import { filterColumnValues, filterNameValues } from '@/utils/text-restrictions';
import { createModalStyles as c } from '@/components/styles/modals/create-modal-styles';
import { getInitialXFormData, toXPayload, validateXForm, type IXCreateRequest, type IXFormErrors, type IXFormState } from '@/api/<group>/<module>';

type ICreateModal = {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: IXCreateRequest) => Promise<IXFormErrors>;
  isSaving?: boolean;
};

const XCreateModal = ({ isOpen, onClose, onSave, isSaving = false }: ICreateModal) => {
  // useMemo, or the object literal re-creates each render and loops the reset effect.
  const initialFormData = useMemo<IXFormState>(() => getInitialXFormData(), []);
  const [formData, setFormData] = useState<IXFormState>(initialFormData);
  const [errors, setErrors] = useState<IXFormErrors>({});

  useEffect(() => {
    if (isOpen) {
      setFormData(initialFormData);
      setErrors({});
    }
  }, [isOpen, initialFormData]);

  // Editing a field clears its error.
  const update = (patch: Partial<IXFormState>) => {
    setFormData((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(patch) as (keyof IXFormState)[]) delete next[key];
      return next;
    });
  };

  const handleSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (isSaving) return;
    const found = validateXForm(formData);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const serverErrors = await onSave(toXPayload(formData));
    setErrors(serverErrors);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose} disablePointerDismissal>
      <DialogContent showCloseButton={true} className={c.CreateDialogConent}>
        <DialogHeader className={c.CreateHeader}>
          <DialogTitle className={c.CreateTitle}>Create X</DialogTitle>
          <p className={c.CreateDescription}>Add a new X to the system.</p>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className={c.CreateForm}>
          <div className={c.CreateBody}>
            <InputField
              label="Code"
              labelStyle="text-sm font-medium"
              isRequired
              placeholder="Enter Code"
              value={formData.code}
              onChange={(ev) => update({ code: filterColumnValues(ev.target.value) })}
              maxLength={32}
              errorMessage={errors.code}
              disabled={isSaving}
            />

            <InputField
              label="Name"
              labelStyle="text-sm font-medium"
              isRequired
              placeholder="Enter Name"
              value={formData.name}
              onChange={(ev) => update({ name: filterNameValues(ev.target.value) })}
              maxLength={255}
              errorMessage={errors.name}
              disabled={isSaving}
            />

            <InputField
              fieldType="textarea"
              rows={5}
              label="Description"
              labelStyle="text-sm font-medium"
              placeholder="Enter Description"
              value={formData.description}
              onChange={(ev) => update({ description: ev.target.value })}
              maxLength={255}
              errorMessage={errors.description}
              disabled={isSaving}
            />
          </div>

          <DialogFooter className={c.CreateFooter}>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving} className="w-full sm:w-auto">
              {isSaving ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default XCreateModal;
```

- `InputField` renders the required marker (`isRequired`), the character counter (from `maxLength`) and the field error (`errorMessage`) itself. Don't add separate markup for them.
- Validation is `validateXForm` in the module's `*.types.ts`. Server field errors come back from `tryCatch` and show on the same fields. Live example of the error handling: `<a create modal that maps server field errors>`.
- A start/end date pair also needs `min`/`max` on the inputs and a submit guard (`05-recipes.md` §1.6).

## `_components/modals/edit-modal.tsx`

Same file as Create, with these differences:

```tsx
import { editModalStyles as e } from '@/components/styles/modals/edit-modal-styles';

type IEditModal = {
  isOpen: boolean;
  record: XRecord | null;
  onClose: () => void;
  onSave: (data: IXCreateRequest) => Promise<IXFormErrors>;
  isSaving?: boolean;
};

const toFormState = (record: XRecord | null): IXFormState => {
  if (!record) return getInitialXFormData();
  return {
    organizationId: String(record.organizationId ?? ''),
    code: record.code || '',
    name: record.name || '',
    description: record.description || '',
  };
};

const XEditModal = ({ isOpen, record, onClose, onSave, isSaving = false }: IEditModal) => {
  const [formData, setFormData] = useState<IXFormState>(() => toFormState(record));
  const [errors, setErrors] = useState<IXFormErrors>({});

  useEffect(() => {
    if (isOpen) {
      setFormData(toFormState(record));
      setErrors({});
    }
  }, [isOpen, record]);

  if (!record) return null;

  // …same update / handleSubmit / body, with e.EditDialogContent / e.EditHeader / e.EditTitle /
  // e.EditDescription / e.EditForm / e.EditBody / e.EditFooter, and the submit
  // button reading {isSaving ? 'Updating...' : 'Update'}.
};
```

## `_components/modals/view-modal.tsx`

```tsx
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SectionCard, SectionTitle, InfoRow } from '@/components/shared/inside-view-modal/inside-view-modal';
import { formatDate } from '@/utils/number-dates';
import { viewModalStyles as v } from '@/components/styles/modals/view-modal-styles';
import type { XRecord } from '@/api/<group>/<module>';

type IViewModal = {
  isOpen: boolean;
  record: XRecord | null;
  onClose: () => void;
};

const XViewModal = ({ isOpen, record, onClose }: IViewModal) => {
  if (!record) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose} disablePointerDismissal>
      <DialogContent className={v.ViewDialogContent} showCloseButton={true}>
        <DialogHeader className={v.ViewHeader}>
          <DialogTitle className={v.ViewTitle}>X Details</DialogTitle>
        </DialogHeader>

        <div className={v.ViewBody}>
          <SectionCard>
            <SectionTitle title="Basic Information" />
            <InfoRow label="Code" value={record.code} />
            <InfoRow label="Name" value={record.name} />
            <InfoRow label="Description" value={record.description || '—'} />
          </SectionCard>

          {/* Audit Information is always the last card. */}
          <SectionCard>
            <SectionTitle title="Audit Information" />
            <InfoRow label="Created Date" value={formatDate(record.createdDate)} />
            <InfoRow label="Created By" value={record.createdUserName} />
            <InfoRow label="Updated Date" value={formatDate(record.updatedDate)} />
            <InfoRow label="Updated By" value={record.updatedUserName} />
          </SectionCard>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default XViewModal;
```

## `_components/modals/delete-modal.tsx` (Deactivate)

```tsx
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { deleteModalStyles as d } from '@/components/styles/modals/delete-modal-styles';
import type { XRecord } from '@/api/<group>/<module>';

type IDeactivateModal = {
  isOpen: boolean;
  record: XRecord | null;
  isPending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

const XDeactivateModal = ({ isOpen, record, isPending = false, onConfirm, onClose }: IDeactivateModal) => {
  if (!record) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose} disablePointerDismissal>
      <DialogContent className={d.DeleteDialogContent}>
        <DialogHeader className={d.DeleteHeader}>
          <DialogTitle className={d.DeleteTitle}>Deactivate X</DialogTitle>
          <p className={d.DeleteDescription}>
            Are you sure you want to deactivate <span className={d.DeleteDescritionSpan}>{record.name}</span>? It will no longer be available across the system.
          </p>
        </DialogHeader>

        <DialogFooter className={d.DeleteFooter}>
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm} disabled={isPending} className="w-full sm:w-auto">
            {isPending ? 'Deactivating...' : 'Deactivate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default XDeactivateModal;
```

## `_components/modals/restore-modal.tsx` (Activate)

The same file with `restoreModalStyles as r` and its `r.Restore*` keys (`RestoreDialogContent`, `RestoreHeader`, `RestoreTitle`, `RestoreDescription`, `RestoreDescritionSpan`, `RestoreFooter`), the title **Activate X**, "It will become available across the system again.", and a `variant="default"` button reading `{isPending ? 'Activating...' : 'Activate'}`.

---

## Optional: local-state variant

For a screen with nothing worth linking to. Three swaps in the parent:

```tsx
import { useTablePagination } from '@/components/shared/data-table';

// 1. Search first, so its debounced term can go into resetDeps.
const { searchTerm, debouncedTerm, isDebouncing, handleSearch } = useSearchTerm();

// 2. Anything that narrows the result set goes in resetDeps: it snaps back to page 1,
//    so the handlers don't need their own reset.
const { page, pageSize, setPage, setPageSize, params } = useTablePagination([debouncedTerm, sort, filters]);

// 3. Modal flags are plain booleans, and the row is passed straight in.
const [selectedRecord, setSelectedRecord] = useState<XRecord | null>(null);
const [isCreateOpen, setIsCreateOpen] = useState(false);
const [isEditOpen, setIsEditOpen] = useState(false);
const [isViewOpen, setIsViewOpen] = useState(false);

const handleOpenEdit = (record: XRecord) => {
  setSelectedRecord(record);
  setIsEditOpen(true);
};

const closeModal = () => {
  setIsCreateOpen(false);
  setIsEditOpen(false);
  setIsViewOpen(false);
  setSelectedRecord(null);
};
```

Pass `sort`/`filters` straight to `setSort`/`setFilters`; `resetDeps` handles the page reset. If the row doesn't carry every field the Edit / View modal shows, still fetch it: `useXById(isEditOpen || isViewOpen ? String(selectedRecord?.id ?? '') : '')`.

## Optional: tabs on the table

`DataTable` renders folder tabs on the card's top edge. Add to the **list**:

```tsx
import { type ITableTab } from '@/components/shared/data-table';
import { FileText, History } from 'lucide-react';

const X_TABS: ITableTab[] = [
  { id: 'active', label: 'Records', icon: FileText },
  { id: 'archive', label: 'Archive', icon: History },
];

<DataTable<IXTableRow>
  // …everything above, plus:
  tabs={X_TABS}
  activeTab={activeTab}
  onTabChange={onTabChange}
/>;
```

And to the **parent**. The tab narrows the result set, so switching tabs resets the page and clears the search, sort and filters that belonged to the old tab:

```tsx
const [activeTab, setActiveTab] = useState('active');

const handleTabChange = (tabId: string) => {
  handleSearch('');
  setSort({ direction: 'asc' });
  setFilters({});
  setActiveTab(tabId);
  if (page !== 1) setPage(1);
};
```

Feed the tab into the query the way the endpoint expects: a param (`includeInactive: activeTab === 'archive'`), or a different query hook per tab. A tab the user may never open fetches nothing until it's shown. In the local-state variant, add `activeTab` to `resetDeps` instead.

## Optional: Copy From row action

Lets the user start a Create prefilled from an existing record, with a fresh code.

1. Register the kind first. `useCopyMasterRecord` only accepts a key that exists in `src/api/_shared/copy-resources.ts`:

```ts
export const copyResources = {
  // …
  x: { endpoint: endpoints.x },
};
```

2. The list adds the action, first in the row:

```tsx
import { useCopyMasterRecord } from '@/hooks/use-copy-master-record';
import { Copy } from 'lucide-react';

const { copyFrom, isCopying } = useCopyMasterRecord('x');

{
  icon: <Icon icon={Copy} />,
  onClick: async (item: IXTableRow) => {
    const code = await copyFrom(item.id);
    if (code) onCopy({ ...structuredClone(item), code });
  },
  variant: 'outline',
  size: 'icon',
  title: 'Copy From',
  disabled: () => isCopying,
}
```

3. The parent keeps the source and opens Create with it:

```tsx
const [copySource, setCopySource] = useState<XRecord | null>(null);

const handleOpenCopy = (record: XRecord) => {
  setCopySource(record);
  updateSearchParams({ modal: 'create', id: null });
};

// handleOpenCreate clears it, and closeModal does too.
{isCreateOpen && <XCreateModal initialRecord={copySource} … />}
```

4. The create modal takes `initialRecord`, builds `initialFormData` from it (`useMemo` on `[initialRecord]`), renders `<CopyFromNotice />` (`src/components/shared/copy-from-notice.tsx`) at the top of the body, and wraps a select's options in `withCopiedSelection(options, formData.someId)` from `@/utils/copy-form-options` so a copied value that isn't in the loaded options still shows.

## Optional: export

```tsx
<DataTable<IXTableRow>
  exportable
  exportTitle="X"
  // exportFormats={['csv']}   ← only when one format is wanted; default is both
  …
/>
```

`exportable` also turns on row selection, so the user can export just the rows they ticked. An export of records about people is personal data leaving the system: confirm with the story that it is wanted.
