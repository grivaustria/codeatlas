import { useState } from 'react';
import { useVersions } from '@/api/versions';
import { Pager } from '@/components/shared/pager';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';

/** The version history list (FR-VER-01). Diff and restore arrive with Phase 6. */
export function HistoryTab({ assetUid }: { assetUid: string }) {
  const [page, setPage] = useState(1);
  const versions = useVersions(assetUid, { page, pageSize: 20 });

  if (versions.isPending) return <LoadingState />;
  if (versions.isError)
    return <ErrorState error={versions.error} onRetry={() => versions.refetch()} />;
  if (versions.data.items.length === 0) return <EmptyState title="No versions yet" />;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground flex items-center gap-2 text-sm">
        Versions are immutable: every save adds one.
        <Badge variant="muted">Compare and restore: Phase 6</Badge>
      </p>
      <ol className="divide-y rounded-lg border">
        {versions.data.items.map((v) => (
          <li key={v.version} className="flex flex-wrap items-center gap-3 p-3 text-sm">
            <span className="font-mono font-medium">{v.version}</span>
            {v.isCurrent ? <Badge variant="success">Current</Badge> : null}
            <span className="min-w-0 flex-1 truncate">{v.changeDescription || '—'}</span>
            <span className="text-muted-foreground text-xs">
              {v.fileCount} {v.fileCount === 1 ? 'file' : 'files'}
            </span>
            <time className="text-muted-foreground text-xs" dateTime={v.createdAt}>
              {new Date(v.createdAt).toLocaleString()}
            </time>
          </li>
        ))}
      </ol>
      <Pager
        page={versions.data.page}
        totalPages={versions.data.totalPages}
        totalCount={versions.data.totalCount}
        onPageChange={setPage}
      />
    </div>
  );
}
