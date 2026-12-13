import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useReferenceList, useReferenceOptions, useSetReferenceActive } from '@/api/classification';
import type { Category } from '@/api/classification';
import DataTable, { type ActionDef, type ColumnDef } from '@/components/shared/data-table';
import { ErrorState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useIsSignedIn } from '@/stores/auth-store';
import { tryCatch } from '@/utils/try-catch';
import { CategoryDialog } from './category-dialog';

/** Parents first, then their children, so the list reads as a tree. */
const asTree = (categories: Category[]): Category[] => {
  const roots = categories.filter(
    (c) => !c.parentUid || !categories.some((p) => p.uid === c.parentUid)
  );
  return roots.flatMap((root) => [root, ...categories.filter((c) => c.parentUid === root.uid)]);
};

export const CategoriesPage = () => {
  const signedIn = useIsSignedIn();
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const list = useReferenceList('categories', {
    pageSize: 100,
    isActive: archived ? false : undefined,
  });
  const parents = useReferenceOptions('categories');
  const setActive = useSetReferenceActive('categories');

  const changeActive = (c: Category, active: boolean) =>
    void tryCatch(() => setActive.mutateAsync({ uid: c.uid, active }), {
      success: `${active ? 'Restored' : 'Archived'} “${c.name}”.`,
      error: `Couldn't ${active ? 'restore' : 'archive'} “${c.name}”.`,
    });

  // The full list (at most 100) in tree order, so the table pages, searches and sorts it in the browser.
  const columns: ColumnDef<Category>[] = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (c) => (
        <div className={c.parentUid ? 'pl-6' : undefined}>
          <p className="font-medium">{c.name}</p>
          {c.description ? (
            <p className="text-muted-foreground line-clamp-1 text-sm">{c.description}</p>
          ) : null}
        </div>
      ),
      text: (c) => c.name,
    },
    {
      key: 'parentName',
      label: 'Parent',
      sortable: true,
      render: (c) => c.parentName ?? '—',
      text: (c) => c.parentName ?? '',
    },
    {
      key: 'assetCount',
      label: 'Assets',
      sortable: true,
      render: (c) => <Badge variant="muted">{c.assetCount} assets</Badge>,
      text: (c) => String(c.assetCount).padStart(6, '0'),
    },
  ];

  const actions: ActionDef<Category>[] = signedIn
    ? [
        { title: 'Edit', icon: <Pencil aria-hidden />, onClick: setEditing },
        {
          title: 'Archive',
          icon: <Archive aria-hidden />,
          onClick: (c) => changeActive(c, false),
          show: (c) => c.isActive,
        },
        {
          title: 'Restore',
          icon: <ArchiveRestore aria-hidden />,
          onClick: (c) => changeActive(c, true),
          show: (c) => !c.isActive,
        },
      ]
    : [];

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold">Categories</h1>
        {signedIn ? (
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={archived}
                onChange={(e) => setArchived(e.target.checked)}
              />
              Show archived
            </label>
            <Button onClick={() => setEditing('new')}>
              <Plus aria-hidden /> New category
            </Button>
          </div>
        ) : null}
      </div>

      {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : null}

      <DataTable<Category>
        caption="Categories"
        data={asTree(list.data?.items ?? [])}
        columns={columns}
        getRowId={(c) => c.uid}
        rowActions={actions}
        searchPlaceholder="Search categories by name"
        isLoading={list.isPending}
        isFetching={list.isFetching}
        exportFormats={['csv', 'excel', 'pdf']}
        exportFileName="codeatlas-categories"
        emptyMessage={
          archived
            ? 'No archived categories.'
            : `No categories yet.${signedIn ? ' Create one to group your assets.' : ''}`
        }
      />

      {signedIn ? (
        <CategoryDialog
          open={editing !== null}
          onOpenChange={(open) => (open ? null : setEditing(null))}
          category={editing === 'new' || editing === null ? undefined : editing}
          parents={parents.data?.items ?? []}
        />
      ) : null}
    </div>
  );
};
