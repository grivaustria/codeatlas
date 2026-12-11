import { Link } from '@tanstack/react-router';
import { GitCompare } from 'lucide-react';
import { useState } from 'react';
import { useAsset } from '@/api/assets';
import { useVersion } from '@/api/versions';
import type { VersionDetail } from '@/api/versions';
import { AssetDocs } from '@/components/shared/asset-docs';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { ExportButton } from '@/components/shared/export-button';
import { canPackageForNpm } from '@/utils/npm-package';
import { Button } from '@/components/ui/button';
import { useIsSignedIn } from '@/stores/auth-store';
import { cn } from '@/utils/cn';
import { ConfigurationTab } from '../detail/_components/configuration-tab';
import { DependenciesTab, ExamplesTab } from '../detail/_components/content-tabs';
import { RestoreVersion } from '../detail/_components/restore-version';
import { SourceTab } from '../detail/_components/source-tab';

const TABS = [
  { id: 'files', label: 'Files' },
  { id: 'docs', label: 'Documentation' },
  { id: 'examples', label: 'Examples' },
  { id: 'dependencies', label: 'Dependencies' },
  { id: 'configuration', label: 'Configuration' },
] as const;

type TabId = (typeof TABS)[number]['id'];

const VersionPanel = ({
  tab,
  version,
  slug,
}: {
  tab: TabId;
  version: VersionDetail;
  slug: string;
}) => {
  if (tab === 'docs') return <AssetDocs docs={version.docs} slug={slug} editable={false} />;
  if (tab === 'examples') return <ExamplesTab examples={version.examples} />;
  if (tab === 'dependencies') return <DependenciesTab dependencies={version.dependencies} />;
  if (tab === 'configuration') return <ConfigurationTab properties={version.properties} />;
  return <SourceTab files={version.files} emptyTitle="This version has no files" />;
};

/** One version, read-only (FR-VER-01): its files, docs, examples, dependencies and properties. */
export const AssetVersionPage = ({ slug, version }: { slug: string; version: string }) => {
  const asset = useAsset(slug);
  const detail = useVersion(asset.data?.uid, version);
  const signedIn = useIsSignedIn();
  const [tab, setTab] = useState<TabId>('files');

  if (asset.isPending || (asset.isSuccess && detail.isPending)) return <LoadingState />;
  if (asset.isError) return <ErrorState error={asset.error} onRetry={() => asset.refetch()} />;
  if (detail.isError) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;
  const a = asset.data;
  const v = detail.data!;

  return (
    <article className="flex max-w-5xl flex-col gap-4">
      <nav aria-label="Breadcrumb" className="text-muted-foreground text-sm">
        <Link to="/assets/$slug" params={{ slug }} className="hover:underline">
          {a.name}
        </Link>{' '}
        /{' '}
        <Link
          to="/assets/$slug"
          params={{ slug }}
          search={{ tab: 'history' }}
          className="hover:underline"
        >
          History
        </Link>{' '}
        / {v.version}
      </nav>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">
            {a.name} <span className="font-mono">{v.version}</span>
          </h1>
          <p className="text-muted-foreground">{v.changeDescription || '—'}</p>
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            {v.isCurrent ? <Badge variant="success">Current</Badge> : null}
            {v.restoredFrom ? <Badge variant="muted">Restored from {v.restoredFrom}</Badge> : null}
            <time className="text-muted-foreground" dateTime={v.createdAt}>
              {new Date(v.createdAt).toLocaleString()}
            </time>
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <ExportButton
            label="Download ZIP"
            target={{ kind: 'version', assetUid: a.uid, slug, version: v.version, part: 'all' }}
          />
          {canPackageForNpm(a) ? (
            <ExportButton
              label="npm package"
              ariaLabel={`Download version ${v.version} as an npm package`}
              target={{ kind: 'npm', assetUid: a.uid, slug, version: v.version }}
            />
          ) : null}
          {v.isCurrent ? null : (
            <>
              <Button variant="outline" asChild>
                <Link
                  to="/assets/$slug/compare"
                  params={{ slug }}
                  search={{ from: v.version, to: 'current' }}
                >
                  <GitCompare aria-hidden /> Compare with current
                </Link>
              </Button>
              {signedIn ? (
                <RestoreVersion
                  assetUid={a.uid}
                  slug={slug}
                  version={v.version}
                  currentVersion={a.currentVersion}
                />
              ) : null}
            </>
          )}
        </div>
      </header>
      <div className="flex flex-wrap gap-1 border-b" role="tablist" aria-label="Version">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'focus-visible:ring-ring/50 -mb-px border-b-2 px-3 py-2 text-sm outline-none focus-visible:ring-[3px]',
              tab === t.id
                ? 'border-primary font-medium'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        <VersionPanel tab={tab} version={v} slug={slug} />
      </div>
    </article>
  );
};
