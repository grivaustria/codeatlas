import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useSetTagActive, useTags } from '@/api/tags';
import type { Tag } from '@/api/tags';
import DataTable, {
  type ActionDef,
  type BulkActionDef,
  type ColumnDef,
  type TableFilters,
  type TableSort,
  useTablePagination,
} from '@/components/shared/data-table';
import { ErrorState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MIN_SEARCH_LENGTH } from '@/constants/search';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { tryCatch } from '@/utils/try-catch';
import { TagDialog } from './tag-dialog';

const STATUS_OPTIONS = ['Active', 'Archived'];

/** Owner page: every tag with its asset count; create, rename, archive and restore (FR-TAG-01). */
export const TagsPage = () => {
  const [term, setTerm] = useState('');
  const [sort, setSort] = useState<TableSort>({ field: undefined, direction: 'asc' });
  const [filters, setFilters] = useState<TableFilters>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<Tag | 'new' | null>(null);
  const debounced = useDebouncedValue(term.trim());
  const search = debounced.length >= MIN_SEARCH_LENGTH ? debounced : undefined;
  // The API lists active or archived tags, not both: the latest checked status wins.
  const status = filters.status?.[filters.status.length - 1];
  const archived = status === 'Archived';
  const { page, pageSize, setPage, setPageSize } = useTablePagination([search, sort, status]);
  const list = useTags({
    page,
    pageSize,
    search,
    sort: sort.field ? `${sort.direction === 'desc' ? '-' : ''}${sort.field}` : undefined,
    isActive: archived ? false : undefined,
  });
  const setActive = useSetTagActive();

  const changeActive = async (tags: Tag[], active: boolean) => {
    const targets = tags.filter((t) => t.isActive !== active);
    if (targets.length === 0) return;
    const what = targets.length === 1 ? `“${targets[0].name}”` : `${targets.length} tags`;
    await tryCatch(
      () => Promise.all(targets.map((t) => setActive.mutateAsync({ uid: t.uid, active }))),
      {
        success: `${active ? 'Restored' : 'Archived'} ${what}.`,
        error: `Couldn't ${active ? 'restore' : 'archive'} ${what}.`,
        onSuccess: () => setSelectedIds([]),
      }
    );
  };

  const columns: ColumnDef<Tag>[] = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (t) => (
        <div>
          <p className="font-medium">{t.name}</p>
          <p className="text-muted-foreground font-mono text-xs">{t.slug}</p>
        </div>
      ),
    },
    {
      key: 'assetCount',
      label: 'Assets',
      render: (t) => (
        <Badge variant="muted">
          {t.assetCount} {t.assetCount === 1 ? 'asset' : 'assets'}
        </Badge>
      ),
      text: (t) => String(t.assetCount),
    },
    {
      key: 'status',
      label: 'Status',
      filterable: true,
      filterOptions: STATUS_OPTIONS,
      render: (t) =>
        t.isActive ? (
          <Badge variant="success">Active</Badge>
        ) : (
          <Badge variant="muted">Archived</Badge>
        ),
      text: (t) => (t.isActive ? 'Active' : 'Archived'),
    },
  ];

  const actions: ActionDef<Tag>[] = [
    { title: 'Rename', icon: <Pencil aria-hidden />, onClick: setEditing },
    {
      title: 'Archive',
      icon: <Archive aria-hidden />,
      onClick: (t) => void changeActive([t], false),
      show: (t) => t.isActive,
    },
    {
      title: 'Restore',
      icon: <ArchiveRestore aria-hidden />,
      onClick: (t) => void changeActive([t], true),
      show: (t) => !t.isActive,
    },
  ];

  const bulkActions: BulkActionDef<Tag>[] = [
    {
      label: 'Archive',
      icon: <Archive aria-hidden />,
      onClick: (tags) => changeActive(tags, false),
      disabled: (tags) => !tags.some((t) => t.isActive),
    },
    {
      label: 'Restore',
      icon: <ArchiveRestore aria-hidden />,
      onClick: (tags) => changeActive(tags, true),
      disabled: (tags) => !tags.some((t) => !t.isActive),
    },
  ];

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold">Tags</h1>
        <Button onClick={() => setEditing('new')}>
          <Plus aria-hidden /> New tag
        </Button>
      </div>

      {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : null}

      <DataTable<Tag>
        caption="Tags"
        data={list.data?.items ?? []}
        columns={columns}
        getRowId={(t) => t.uid}
        rowActions={actions}
        searchTerm={term}
        setSearchTerm={setTerm}
        searchPlaceholder="Search tags by name"
        serverSearch
        isSearching={term.trim() !== debounced || (list.isFetching && Boolean(search))}
        sort={sort}
        onSortChange={setSort}
        filters={filters}
        onFiltersChange={setFilters}
        isLoading={list.isPending}
        isFetching={list.isFetching}
        page={list.data?.page ?? page}
        pageSize={pageSize}
        totalCount={list.data?.totalCount ?? 0}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        selectable
        bulkActions={bulkActions}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        exportFormats={['csv', 'excel', 'pdf']}
        exportFileName="codeatlas-tags"
        emptyMessage={
          archived
            ? 'No archived tags.'
            : search
              ? 'No matches.'
              : 'No tags yet. Create one, or add tags while editing an asset.'
        }
      />

      <TagDialog
        open={editing !== null}
        onOpenChange={(open) => (open ? null : setEditing(null))}
        tag={editing === 'new' || editing === null ? undefined : editing}
      />
    </div>
  );
};
