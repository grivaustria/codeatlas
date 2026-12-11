import { Link } from '@tanstack/react-router';
import { Archive, ArchiveRestore, Eye, FilePen, Lock, Pencil, SquareCode } from 'lucide-react';
import { useEffect, useRef, type ComponentType } from 'react';
import { useAsset, useRecordAssetView, useSetAssetActive } from '@/api/assets';
import type { Asset } from '@/api/assets';
import { useVersion } from '@/api/versions';
import type { PreviewFrameProps } from '@/components/preview/preview-types';
import { AssetDocs } from '@/components/shared/asset-docs';
import { FavoriteToggle } from '@/components/shared/favorite-toggle';
import { MarkdownView } from '@/components/shared/markdown-view';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { ExportButton } from '@/components/shared/export-button';
import { canPackageForNpm } from '@/utils/npm-package';
import { Button } from '@/components/ui/button';
import { isTestFile } from '@/constants/doc-sections';
import { sectionByTypeCode } from '@/constants/library-sections';
import { useIsSignedIn } from '@/stores/auth-store';
import { DependenciesTab, ExamplesTab } from './_components/content-tabs';
import { LicensePanel } from './_components/license-panel';
import type { DetailTab } from './_components/detail-tab-ids';
import { DetailTabs } from './_components/detail-tabs';
import { HistoryTab } from './_components/history-tab';
import { ConfigurationTab } from './_components/configuration-tab';
import { PreviewTab } from './_components/preview-tab';
import { SourceTab } from './_components/source-tab';

type AssetDetailPageProps = {
  slug: string;
  tab?: DetailTab;
  onTabChange?: (tab: DetailTab) => void;
  /** The preview frame; the route leaves it unset (Sandpack). Tests pass a plain one. */
  previewFrame?: ComponentType<PreviewFrameProps>;
};

export const AssetDetailPage = (props: AssetDetailPageProps) => {
  const { slug, tab = 'overview', onTabChange, previewFrame } = props;
  const asset = useAsset(slug);
  const signedIn = useIsSignedIn();
  const setActive = useSetAssetActive();
  useViewPing(asset.data);

  if (asset.isPending) return <LoadingState />;
  if (asset.isError) return <ErrorState error={asset.error} onRetry={() => asset.refetch()} />;

  const a = asset.data;
  const section = sectionByTypeCode(a.type.code);

  return (
    <article className="flex max-w-5xl flex-col gap-6">
      <nav aria-label="Breadcrumb" className="text-muted-foreground text-sm">
        {section ? (
          <Link
            to="/library/$section"
            params={{ section: section.section }}
            className="hover:underline"
          >
            {section.label}
          </Link>
        ) : (
          a.type.name
        )}{' '}
        / {a.name}
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">{a.name}</h1>
          <p className="text-muted-foreground">{a.summary}</p>
          <div className="flex flex-wrap gap-1.5">
            <Badge>{a.type.name}</Badge>
            {a.technology ? <Badge variant="outline">{a.technology.name}</Badge> : null}
            {a.category ? <Badge variant="outline">{a.category.name}</Badge> : null}
            {a.currentVersion ? (
              <Badge variant="outline" className="font-mono">
                v{a.currentVersion}
              </Badge>
            ) : null}
            {a.visibility === 'Private' ? (
              <Badge variant="muted">
                <Lock className="size-3" aria-hidden /> Private
              </Badge>
            ) : (
              <Badge variant="success">Public</Badge>
            )}
            {!a.isActive ? <Badge variant="muted">Archived</Badge> : null}
          </div>
          {a.tags.length > 0 ? (
            <ul aria-label="Tags" className="flex flex-wrap gap-2 text-sm">
              {a.tags.map((t) => (
                <li key={t.slug} className="text-muted-foreground">
                  #{t.name}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {a.currentVersion ? (
            <>
              <ExportButton
                label="Download ZIP"
                target={{
                  kind: 'version',
                  assetUid: a.uid,
                  slug: a.slug,
                  version: 'current',
                  part: 'all',
                }}
              />
              {canPackageForNpm(a) ? (
                <ExportButton
                  label="npm package"
                  ariaLabel="Download as an npm package"
                  target={{ kind: 'npm', assetUid: a.uid, slug: a.slug, version: 'current' }}
                />
              ) : null}
              <ExportButton
                label="Docs ZIP"
                ariaLabel="Docs ZIP: download the documentation only"
                target={{
                  kind: 'version',
                  assetUid: a.uid,
                  slug: a.slug,
                  version: 'current',
                  part: 'docs',
                }}
              />
            </>
          ) : null}
          {signedIn ? (
            <>
              <FavoriteToggle asset={a} />
              <Button asChild>
                <Link to="/assets/$slug/workspace" params={{ slug: a.slug }}>
                  <SquareCode aria-hidden /> Open in editor
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/assets/$slug/content" params={{ slug: a.slug }}>
                  <FilePen aria-hidden /> Edit content
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/assets/$slug/edit" params={{ slug: a.slug }}>
                  <Pencil aria-hidden /> Edit details
                </Link>
              </Button>
              <Button
                variant="outline"
                disabled={setActive.isPending}
                onClick={() => setActive.mutate({ uid: a.uid, active: !a.isActive })}
              >
                {a.isActive ? <Archive aria-hidden /> : <ArchiveRestore aria-hidden />}
                {a.isActive ? 'Archive' : 'Restore'}
              </Button>
            </>
          ) : null}
        </div>
      </header>
      {setActive.isError ? <ErrorState error={setActive.error} /> : null}

      <AssetContent
        asset={a}
        tab={tab}
        onTabChange={onTabChange ?? (() => undefined)}
        previewFrame={previewFrame}
      />
    </article>
  );
};

/** Counts one visit per asset per page load (D-12); StrictMode's double effect is ignored. */
const useViewPing = (asset: Asset | undefined) => {
  const recordView = useRecordAssetView();
  const counted = useRef<string | null>(null);
  const uid = asset?.isActive ? asset.uid : undefined;
  const { mutate } = recordView;
  useEffect(() => {
    if (!uid || counted.current === uid) return;
    counted.current = uid;
    mutate(uid);
  }, [uid, mutate]);
};

const AssetContent = ({
  asset,
  tab,
  onTabChange,
  previewFrame,
}: {
  asset: Asset;
  tab: DetailTab;
  onTabChange: (tab: DetailTab) => void;
  previewFrame?: ComponentType<PreviewFrameProps>;
}) => {
  const signedIn = useIsSignedIn();
  const version = useVersion(asset.uid, 'current', Boolean(asset.currentVersion));
  const files = version.data?.files ?? [];
  const sources = files.filter((f) => !isTestFile(f.path));
  const tests = files.filter((f) => isTestFile(f.path));
  const active = tab === 'tests' && tests.length === 0 ? 'overview' : tab;

  const panel = () => {
    if (active === 'history')
      return (
        <HistoryTab
          assetUid={asset.uid}
          slug={asset.slug}
          currentVersion={asset.currentVersion}
          canRestore={signedIn}
        />
      );
    if (active === 'overview') return <OverviewPanel asset={asset} version={version.data} />;
    if (!asset.currentVersion) return <EmptyState title="No versions yet" />;
    if (version.isPending) return <LoadingState />;
    if (version.isError)
      return <ErrorState error={version.error} onRetry={() => version.refetch()} />;
    const v = version.data;
    if (active === 'preview')
      return (
        <PreviewTab
          files={files}
          properties={v.properties}
          source={{ asset: asset.slug, version: v.version, name: asset.name }}
          frame={previewFrame}
        />
      );
    if (active === 'configuration') return <ConfigurationTab properties={v.properties} />;
    if (active === 'source') return <SourceTab files={sources} emptyTitle="No source files yet" />;
    if (active === 'tests') return <SourceTab files={tests} emptyTitle="No tests yet" />;
    if (active === 'docs') return <AssetDocs docs={v.docs} slug={asset.slug} editable={signedIn} />;
    if (active === 'examples')
      return <ExamplesTab examples={v.examples} language={asset.technology?.code} />;
    return <DependenciesTab dependencies={v.dependencies} />;
  };

  return (
    <div className="flex flex-col gap-4">
      <DetailTabs active={active} onChange={onTabChange} hasTests={tests.length > 0} />
      <div role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`}>
        {panel()}
      </div>
    </div>
  );
};

const OverviewPanel = ({
  asset,
  version,
}: {
  asset: Asset;
  version: { docs: { section: string; markdown: string }[] } | undefined;
}) => {
  const overview = version?.docs.find((d) => d.section === 'overview');
  return (
    <div className="flex flex-col gap-4">
      {overview ? <MarkdownView markdown={overview.markdown} /> : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-lg border p-4 text-sm">
        <dt className="text-muted-foreground">Current version</dt>
        <dd className="font-mono">{asset.currentVersion ?? '—'}</dd>
        <dt className="text-muted-foreground">Created</dt>
        <dd>{new Date(asset.createdAt).toLocaleString()}</dd>
        <dt className="text-muted-foreground">Last updated</dt>
        <dd>{asset.updatedAt ? new Date(asset.updatedAt).toLocaleString() : '—'}</dd>
        <dt className="text-muted-foreground">Views</dt>
        <dd className="flex items-center gap-1">
          <Eye className="size-3.5" aria-hidden /> {asset.viewCount}
        </dd>
        <dt className="text-muted-foreground">Slug</dt>
        <dd className="font-mono">{asset.slug}</dd>
      </dl>
      <LicensePanel asset={asset} />
    </div>
  );
};
