import { Link } from '@tanstack/react-router';
import { Eye, GitCompare } from 'lucide-react';
import { useState } from 'react';
import { useVersions } from '@/api/versions';
import { Pager } from '@/components/shared/pager';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RestoreVersion } from './restore-version';

type HistoryTabProps = {
  assetUid: string;
  slug: string;
  currentVersion: string | null;
  /** The owner may restore old versions (the server enforces it too). */
  canRestore: boolean;
};

/** The version history (FR-VER-01, FR-VER-03): view any version and restore an old one as a new version. */
export const HistoryTab = ({ assetUid, slug, currentVersion, canRestore }: HistoryTabProps) => {
  const [page, setPage] = useState(1);
  const versions = useVersions(assetUid, { page, pageSize: 20 });

  if (versions.isPending) return <LoadingState />;
  if (versions.isError)
    return <ErrorState error={versions.error} onRetry={() => versions.refetch()} />;
  if (versions.data.items.length === 0) return <EmptyState title="No versions yet" />;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">
          Versions are immutable: every save, and every restore, adds one.
        </p>
        {versions.data.totalCount > 1 ? (
          <Button size="sm" variant="outline" asChild>
            <Link to="/assets/$slug/compare" params={{ slug }}>
              <GitCompare aria-hidden /> Compare versions
            </Link>
          </Button>
        ) : null}
      </div>
      <ol className="divide-y rounded-lg border">
        {versions.data.items.map((v) => (
          <li key={v.version} className="flex flex-wrap items-center gap-3 p-3 text-sm">
            <span className="font-mono font-medium">{v.version}</span>
            {v.isCurrent ? <Badge variant="success">Current</Badge> : null}
            {v.restoredFrom ? <Badge variant="muted">Restored from {v.restoredFrom}</Badge> : null}
            <span className="min-w-0 flex-1 truncate">{v.changeDescription || '—'}</span>
            <span className="text-muted-foreground text-xs">
              {v.fileCount} {v.fileCount === 1 ? 'file' : 'files'}
            </span>
            <time className="text-muted-foreground text-xs" dateTime={v.createdAt}>
              {new Date(v.createdAt).toLocaleString()}
            </time>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" asChild>
                <Link
                  to="/assets/$slug/versions/$version"
                  params={{ slug, version: v.version }}
                  aria-label={`View version ${v.version}`}
                >
                  <Eye aria-hidden /> View
                </Link>
              </Button>
              {v.isCurrent ? null : (
                <Button size="sm" variant="ghost" asChild>
                  <Link
                    to="/assets/$slug/compare"
                    params={{ slug }}
                    search={{ from: v.version, to: 'current' }}
                    aria-label={`Compare version ${v.version} with the current one`}
                  >
                    <GitCompare aria-hidden /> Compare
                  </Link>
                </Button>
              )}
              {canRestore && !v.isCurrent ? (
                <RestoreVersion
                  assetUid={assetUid}
                  slug={slug}
                  version={v.version}
                  currentVersion={currentVersion}
                  size="sm"
                />
              ) : null}
            </div>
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
};
