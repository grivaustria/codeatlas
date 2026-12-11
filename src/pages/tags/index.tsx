import { Archive, ArchiveRestore, Pencil, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { useSetTagActive, useTags } from '@/api/tags';
import type { Tag } from '@/api/tags';
import { Pager } from '@/components/shared/pager';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DEFAULT_PAGE_SIZE, MIN_SEARCH_LENGTH } from '@/constants/search';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { TagDialog } from './tag-dialog';

/** Owner page: every tag with its asset count; create, rename, archive and restore (FR-TAG-01). */
export const TagsPage = () => {
  const [archived, setArchived] = useState(false);
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Tag | 'new' | null>(null);
  const debounced = useDebouncedValue(term.trim());
  const search = debounced.length >= MIN_SEARCH_LENGTH ? debounced : undefined;
  const list = useTags({
    page,
    pageSize: DEFAULT_PAGE_SIZE,
    search,
    isActive: archived ? false : undefined,
  });
  const setActive = useSetTagActive();

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold">Tags</h1>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={archived}
              onChange={(e) => {
                setArchived(e.target.checked);
                setPage(1);
              }}
            />
            Show archived
          </label>
          <Button onClick={() => setEditing('new')}>
            <Plus aria-hidden /> New tag
          </Button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" aria-hidden />
        <Input
          aria-label="Search tags"
          placeholder={`Search tags… (${MIN_SEARCH_LENGTH}+ characters)`}
          className="pl-8"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {list.isPending ? <LoadingState /> : null}
      {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : null}
      {setActive.isError ? <ErrorState error={setActive.error} /> : null}
      {list.isSuccess && list.data.items.length === 0 ? (
        <EmptyState title={archived ? 'No archived tags' : search ? 'No matches' : 'No tags yet'}>
          {!archived && !search ? 'Create one, or add tags while editing an asset.' : null}
        </EmptyState>
      ) : null}
      {list.isSuccess && list.data.items.length > 0 ? (
        <>
          <ul className="divide-y rounded-lg border">
            {list.data.items.map((t) => (
              <li key={t.uid} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{t.name}</p>
                  <p className="text-muted-foreground font-mono text-xs">{t.slug}</p>
                </div>
                <Badge variant="muted">
                  {t.assetCount} {t.assetCount === 1 ? 'asset' : 'assets'}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Rename ${t.name}`}
                  onClick={() => setEditing(t)}
                >
                  <Pencil aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${t.isActive ? 'Archive' : 'Restore'} ${t.name}`}
                  disabled={setActive.isPending}
                  onClick={() => setActive.mutate({ uid: t.uid, active: !t.isActive })}
                >
                  {t.isActive ? <Archive aria-hidden /> : <ArchiveRestore aria-hidden />}
                </Button>
              </li>
            ))}
          </ul>
          <Pager
            page={list.data.page}
            totalPages={list.data.totalPages}
            totalCount={list.data.totalCount}
            onPageChange={setPage}
          />
        </>
      ) : null}

      <TagDialog
        open={editing !== null}
        onOpenChange={(open) => (open ? null : setEditing(null))}
        tag={editing === 'new' || editing === null ? undefined : editing}
      />
    </div>
  );
};
