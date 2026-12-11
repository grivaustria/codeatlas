import { Link } from '@tanstack/react-router';
import { lazy, Suspense, useState, type ComponentType } from 'react';
import { useAsset } from '@/api/assets';
import { useVersionCompare, useVersions } from '@/api/versions';
import type { DiffStatus, VersionDiffEntry, VersionSummary } from '@/api/versions';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import type { DiffViewProps } from '@/components/version-diff/diff-view-types';
import { cn } from '@/utils/cn';

// Monaco loads only when a diff shows (NFR-PERF-02).
const MonacoDiff = lazy(() =>
  import('@/components/version-diff/monaco-diff').then((m) => ({ default: m.MonacoDiff }))
);

const DefaultDiffView = (props: DiffViewProps) => {
  return (
    <Suspense fallback={<LoadingState label="Loading the diff…" />}>
      <MonacoDiff {...props} />
    </Suspense>
  );
};

const STATUS: Record<DiffStatus, { label: string; variant: 'success' | 'muted' | 'outline' }> = {
  added: { label: 'Added', variant: 'success' },
  removed: { label: 'Removed', variant: 'muted' },
  modified: { label: 'Modified', variant: 'outline' },
  unchanged: { label: 'Unchanged', variant: 'muted' },
};

type Pair = { from?: string; to?: string };

type AssetComparePageProps = Pair & {
  slug: string;
  onChange: (next: Pair) => void;
  /** The diff view; the route leaves it unset (Monaco). Tests pass a plain one. */
  diffView?: ComponentType<DiffViewProps>;
};

/**
 * The default pair: the newest older version against `current`, which the server resolves, so a link keeps
 * meaning "the current one" after the next save.
 */
const defaults = (items: VersionSummary[], pair: Pair): { from: string; to: string } => {
  const previous = items.find((v) => !v.isCurrent)?.version ?? '';
  return { from: pair.from ?? previous, to: pair.to ?? 'current' };
};

/** Compare two versions (FR-VER-03, D-42): changed files, docs and properties, side by side. */
export const AssetComparePage = (props: AssetComparePageProps) => {
  const { slug, onChange, diffView: DiffView = DefaultDiffView } = props;
  const asset = useAsset(slug);
  const versions = useVersions(asset.data?.uid, { page: 1, pageSize: 100 });
  const items = versions.data?.items ?? [];
  const { from, to } = defaults(items, props);
  const diff = useVersionCompare(asset.data?.uid, from, to);
  const [showUnchanged, setShowUnchanged] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [inline, setInline] = useState(false);

  if (asset.isPending || versions.isPending) return <LoadingState />;
  if (asset.isError) return <ErrorState error={asset.error} onRetry={() => asset.refetch()} />;
  if (versions.isError)
    return <ErrorState error={versions.error} onRetry={() => versions.refetch()} />;

  const entries = diff.data ?? [];
  const shown = entries.filter((e) => showUnchanged || e.status !== 'unchanged');
  const active: VersionDiffEntry | undefined =
    shown.find((e) => e.path === selected) ?? shown.find((e) => e.status !== 'unchanged');
  const choices = [{ value: 'current', label: 'Current' }].concat(
    items.map((v) => ({ value: v.version, label: v.version }))
  );

  return (
    <article className="flex flex-col gap-4">
      <nav aria-label="Breadcrumb" className="text-muted-foreground text-sm">
        <Link to="/assets/$slug" params={{ slug }} className="hover:underline">
          {asset.data.name}
        </Link>{' '}
        / Compare versions
      </nav>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="compare-from">From</Label>
          <NativeSelect
            id="compare-from"
            className="w-36"
            value={from}
            onChange={(e) => onChange({ from: e.target.value, to })}
          >
            {choices.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="compare-to">To</Label>
          <NativeSelect
            id="compare-to"
            className="w-36"
            value={to}
            onChange={(e) => onChange({ from, to: e.target.value })}
          >
            {choices.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            className="accent-primary size-4"
            checked={showUnchanged}
            onChange={(e) => setShowUnchanged(e.target.checked)}
          />
          Show unchanged
        </label>
        <Button
          size="sm"
          variant="outline"
          className="mb-0.5 ml-auto"
          aria-pressed={inline}
          onClick={() => setInline((v) => !v)}
        >
          {inline ? 'Side by side' : 'Inline'}
        </Button>
      </div>

      {from === to ? <EmptyState title="Choose two different versions" /> : null}
      {diff.isPending && from !== to ? <LoadingState label="Comparing…" /> : null}
      {diff.isError ? <ErrorState error={diff.error} onRetry={() => diff.refetch()} /> : null}
      {diff.isSuccess && shown.length === 0 ? (
        <EmptyState title="These versions are identical" />
      ) : null}
      {diff.isSuccess && shown.length > 0 ? (
        <div className="grid min-h-112 gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <ul aria-label="Changed entries" className="flex flex-col gap-0.5 text-sm">
            {shown.map((e) => (
              <li key={e.path}>
                <button
                  type="button"
                  aria-current={active?.path === e.path ? 'true' : undefined}
                  onClick={() => setSelected(e.path)}
                  className={cn(
                    'hover:bg-accent flex w-full items-center gap-2 rounded-md px-2 py-1 text-left',
                    active?.path === e.path ? 'bg-accent' : null
                  )}
                >
                  <span className="min-w-0 flex-1 truncate font-mono text-xs">{e.path}</span>
                  <Badge variant={STATUS[e.status].variant}>{STATUS[e.status].label}</Badge>
                </button>
              </li>
            ))}
          </ul>
          <section
            aria-label={active ? `Diff of ${active.path}` : 'Diff'}
            className="h-128 overflow-hidden rounded-lg border"
          >
            {active ? (
              <DiffView
                path={active.path}
                original={active.fromText ?? ''}
                modified={active.toText ?? ''}
                inline={inline}
              />
            ) : (
              <EmptyState title="Pick an entry to see its changes" />
            )}
          </section>
        </div>
      ) : null}
    </article>
  );
};
