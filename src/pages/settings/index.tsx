import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useReferenceList, useSetReferenceActive } from '@/api/classification';
import type { AssetType, Technology } from '@/api/classification';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import { PreviewPackages } from './preview-packages';
import { ReferenceDialog, type ReferenceDialogKind } from './reference-dialog';

type SettingsTab = ReferenceDialogKind | 'previewPackages';

const TABS: { kind: SettingsTab; label: string }[] = [
  { kind: 'assetTypes', label: 'Asset types' },
  { kind: 'technologies', label: 'Technologies' },
  { kind: 'previewPackages', label: 'Preview packages' },
];

export const SettingsPage = () => {
  const [tab, setTab] = useState<SettingsTab>('assetTypes');
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <div role="tablist" aria-label="Settings sections" className="flex gap-1 border-b">
        {TABS.map((t) => (
          <button
            key={t.kind}
            role="tab"
            aria-selected={tab === t.kind}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-sm',
              tab === t.kind
                ? 'border-primary font-medium'
                : 'text-muted-foreground border-transparent'
            )}
            onClick={() => setTab(t.kind)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'previewPackages' ? <PreviewPackages /> : <ReferenceTable key={tab} kind={tab} />}
    </div>
  );
};

const ReferenceTable = ({ kind }: { kind: ReferenceDialogKind }) => {
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<AssetType | Technology | 'new' | null>(null);
  const list = useReferenceList(kind, { pageSize: 100, isActive: archived ? false : undefined });
  const setActive = useSetReferenceActive(kind);
  const items: (AssetType | Technology)[] = list.data?.items ?? [];

  return (
    <section role="tabpanel" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={archived}
            onChange={(e) => setArchived(e.target.checked)}
          />
          Show archived
        </label>
        <Button onClick={() => setEditing('new')}>
          <Plus aria-hidden /> New
        </Button>
      </div>
      {list.isPending ? <LoadingState /> : null}
      {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : null}
      {setActive.isError ? <ErrorState error={setActive.error} /> : null}
      {list.isSuccess && items.length === 0 ? <EmptyState title="Nothing here" /> : null}
      {list.isSuccess && items.length > 0 ? (
        <table className="w-full text-sm">
          <thead className="text-muted-foreground text-left">
            <tr>
              <th className="py-2 font-medium">Name</th>
              <th className="py-2 font-medium">Code</th>
              <th className="py-2 font-medium">
                {kind === 'technologies' ? 'Language' : 'Description'}
              </th>
              <th className="py-2 font-medium">Order</th>
              <th className="py-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((item) => (
              <tr key={item.uid}>
                <td className="py-2 font-medium">{item.name}</td>
                <td className="py-2 font-mono">{item.code}</td>
                <td className="text-muted-foreground py-2">
                  {'language' in item ? item.language : (item.description ?? '—')}
                </td>
                <td className="py-2 tabular-nums">{item.sortOrder}</td>
                <td className="py-2 text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => setEditing(item)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${item.isActive ? 'Archive' : 'Restore'} ${item.name}`}
                    disabled={setActive.isPending}
                    onClick={() => setActive.mutate({ uid: item.uid, active: !item.isActive })}
                  >
                    {item.isActive ? <Archive aria-hidden /> : <ArchiveRestore aria-hidden />}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <ReferenceDialog
        kind={kind}
        open={editing !== null}
        onOpenChange={(open) => (open ? null : setEditing(null))}
        item={editing === 'new' || editing === null ? undefined : editing}
      />
    </section>
  );
};
