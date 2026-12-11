import { Link } from '@tanstack/react-router';
import { Archive, ArchiveRestore, PackagePlus, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useScratchList, useSetScratchActive } from '@/api/workspaces';
import type { ScratchSummary } from '@/api/workspaces';
import { PREVIEW_TEMPLATES } from '@/components/preview/preview-files';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import { PromoteDialog } from './promote-dialog';
import { ScratchDialog } from './scratch-dialog';

const TEMPLATE_LABELS = Object.fromEntries(PREVIEW_TEMPLATES.map((t) => [t.id, t.label]));

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

type RowProps = {
  item: ScratchSummary;
  busy: boolean;
  onRename: () => void;
  onPromote: () => void;
  onToggle: () => void;
};

const ScratchRow = ({ item, busy, onRename, onPromote, onToggle }: RowProps) => {
  return (
    <tr>
      <td className="py-2">
        {item.isActive ? (
          <Link
            to="/scratch/$uid"
            params={{ uid: item.uid }}
            className="font-medium hover:underline"
          >
            {item.name}
          </Link>
        ) : (
          <span className="text-muted-foreground">{item.name}</span>
        )}
      </td>
      <td className="py-2">{item.template ? TEMPLATE_LABELS[item.template] : 'Automatic'}</td>
      <td className="py-2">{item.fileCount}</td>
      <td className="text-muted-foreground py-2">{formatDate(item.updatedAt)}</td>
      <td className="py-2 text-right whitespace-nowrap">
        {item.isActive ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Rename ${item.name}`}
              onClick={onRename}
            >
              <Pencil aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Promote ${item.name} to an asset`}
              onClick={onPromote}
            >
              <PackagePlus aria-hidden />
            </Button>
          </>
        ) : null}
        <Button
          variant="ghost"
          size="icon"
          aria-label={`${item.isActive ? 'Archive' : 'Restore'} ${item.name}`}
          disabled={busy}
          onClick={onToggle}
        >
          {item.isActive ? <Archive aria-hidden /> : <ArchiveRestore aria-hidden />}
        </Button>
      </td>
    </tr>
  );
};

/** Scratch Workspace (FR-SCR-01/02, D-35): private multi-file playgrounds, promoted to assets on request. */
export const ScratchPage = () => {
  const [archived, setArchived] = useState(false);
  const list = useScratchList(archived);
  const setActive = useSetScratchActive();
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<ScratchSummary | null>(null);
  const [promoting, setPromoting] = useState<ScratchSummary | null>(null);
  const items = list.data ?? [];

  return (
    <div className="flex max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Scratch Workspace</h1>
          <p className="text-muted-foreground text-sm">
            Try ideas in a private multi-file editor with a live preview. Nothing becomes an asset
            until you promote it.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden /> New scratch project
        </Button>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="accent-primary size-4"
          checked={archived}
          onChange={(e) => setArchived(e.target.checked)}
        />
        Show archived projects
      </label>
      {list.isPending ? <LoadingState /> : null}
      {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : null}
      {setActive.isError ? <ErrorState error={setActive.error} /> : null}
      {list.isSuccess && items.length === 0 ? (
        <EmptyState title={archived ? 'No archived projects' : 'No scratch projects yet'} />
      ) : null}
      {items.length > 0 ? (
        <table className="w-full text-sm">
          <thead className="text-muted-foreground text-left">
            <tr>
              <th className="py-2 font-medium">Name</th>
              <th className="py-2 font-medium">Template</th>
              <th className="py-2 font-medium">Files</th>
              <th className="py-2 font-medium">Updated</th>
              <th className="py-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((item) => (
              <ScratchRow
                key={item.uid}
                item={item}
                busy={setActive.isPending}
                onRename={() => setRenaming(item)}
                onPromote={() => setPromoting(item)}
                onToggle={() => setActive.mutate({ uid: item.uid, active: !item.isActive })}
              />
            ))}
          </tbody>
        </table>
      ) : null}
      <ScratchDialog open={creating} onOpenChange={setCreating} />
      <ScratchDialog
        open={renaming !== null}
        onOpenChange={(open) => (open ? null : setRenaming(null))}
        item={renaming ?? undefined}
      />
      {promoting ? (
        <PromoteDialog
          open
          onOpenChange={(open) => (open ? null : setPromoting(null))}
          uid={promoting.uid}
          name={promoting.name}
        />
      ) : null}
    </div>
  );
};
