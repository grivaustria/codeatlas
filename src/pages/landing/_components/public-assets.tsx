import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useAssets } from '@/api/assets';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { TagChips } from '@/components/shared/tag-chips';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LIBRARY_SECTIONS } from '@/constants/library-sections';
import { cn } from '@/utils/cn';

const ALL = 'all';
const SHOWN = 6;

const TABS = [
  { id: ALL, label: 'All', typeCode: undefined, section: 'components' },
  ...LIBRARY_SECTIONS.map((s) => ({
    id: s.section,
    label: s.label,
    typeCode: s.typeCode,
    section: s.section,
  })),
];

/** The newest Public assets, by type, straight from the library (server-paged, never the whole table). */
export const PublicAssets = () => {
  const [tabId, setTabId] = useState(ALL);
  const tab = TABS.find((t) => t.id === tabId) ?? TABS[0];
  const assets = useAssets({
    visibility: 'Public',
    type: tab.typeCode,
    sort: '-updatedAt',
    page: 1,
    pageSize: SHOWN,
  });

  return (
    <div className="flex flex-col gap-5">
      <div
        role="group"
        aria-label="Asset type"
        className="bg-card flex flex-wrap gap-1 self-start rounded-lg border p-1"
      >
        {TABS.map((t) => (
          <Button
            key={t.id}
            variant={t.id === tabId ? 'default' : 'ghost'}
            className="h-10"
            aria-pressed={t.id === tabId}
            onClick={() => setTabId(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {assets.isPending ? <LoadingState label="Loading Public assets…" /> : null}
      {assets.isError ? <ErrorState error={assets.error} onRetry={() => assets.refetch()} /> : null}
      {assets.isSuccess && assets.data.items.length === 0 ? (
        <EmptyState title="No Public assets here yet">
          Assets appear here once the owner marks them Public.
        </EmptyState>
      ) : null}
      {assets.isSuccess && assets.data.items.length > 0 ? (
        <ul
          className={cn(
            'grid gap-3 sm:grid-cols-2 lg:grid-cols-3',
            assets.isPlaceholderData && 'opacity-60'
          )}
        >
          {assets.data.items.map((asset) => (
            <li
              key={asset.uid}
              className="bg-card hover:border-primary flex h-full flex-col gap-2 rounded-lg border p-4"
            >
              <span className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
                <span className="font-medium tracking-wide uppercase">
                  {asset.type.name}
                  {asset.technology ? ` · ${asset.technology.name}` : ''}
                </span>
                {asset.currentVersion ? (
                  <span className="font-mono">v{asset.currentVersion}</span>
                ) : null}
              </span>
              <Link
                to="/assets/$slug"
                params={{ slug: asset.slug }}
                className="focus-visible:ring-ring/50 self-start rounded-sm font-mono text-base font-medium outline-none hover:underline focus-visible:ring-[3px]"
              >
                {asset.name}
              </Link>
              <p className="text-muted-foreground line-clamp-2 text-sm">{asset.summary}</p>
              <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                {asset.license ? <Badge variant="outline">{asset.license.name}</Badge> : null}
                <TagChips tags={asset.tags} typeCode={asset.type.code} max={3} />
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <Button asChild variant="outline" className="h-10 self-start">
        <Link to="/library/$section" params={{ section: tab.section }}>
          {tab.id === ALL ? 'Open the library' : `All ${tab.label}`} <ArrowRight aria-hidden />
        </Link>
      </Button>
    </div>
  );
};
