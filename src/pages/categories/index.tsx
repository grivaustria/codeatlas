import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useReferenceList, useReferenceOptions, useSetReferenceActive } from '@/api/classification';
import type { Category } from '@/api/classification';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useIsSignedIn } from '@/stores/auth-store';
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

      {list.isPending ? <LoadingState /> : null}
      {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : null}
      {setActive.isError ? <ErrorState error={setActive.error} /> : null}
      {list.isSuccess && list.data.items.length === 0 ? (
        <EmptyState title={archived ? 'No archived categories' : 'No categories yet'}>
          {signedIn && !archived ? 'Create one to group your assets.' : null}
        </EmptyState>
      ) : null}
      {list.isSuccess && list.data.items.length > 0 ? (
        <ul className="divide-y rounded-lg border">
          {asTree(list.data.items).map((c) => (
            <li key={c.uid} className="flex items-center gap-3 p-3">
              <div className={c.parentUid ? 'min-w-0 flex-1 pl-6' : 'min-w-0 flex-1'}>
                <p className="font-medium">{c.name}</p>
                {c.description ? (
                  <p className="text-muted-foreground truncate text-sm">{c.description}</p>
                ) : null}
              </div>
              <Badge variant="muted">{c.assetCount} assets</Badge>
              {signedIn ? (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${c.name}`}
                    onClick={() => setEditing(c)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${c.isActive ? 'Archive' : 'Restore'} ${c.name}`}
                    disabled={setActive.isPending}
                    onClick={() => setActive.mutate({ uid: c.uid, active: !c.isActive })}
                  >
                    {c.isActive ? <Archive aria-hidden /> : <ArchiveRestore aria-hidden />}
                  </Button>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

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
