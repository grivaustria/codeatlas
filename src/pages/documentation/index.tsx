import { Link } from '@tanstack/react-router';
import { ArrowLeft, BookOpen, Search } from 'lucide-react';
import { useState } from 'react';
import { useAsset, useAssets } from '@/api/assets';
import { useVersion } from '@/api/versions';
import { AssetDocs } from '@/components/shared/asset-docs';
import { Pager } from '@/components/shared/pager';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { Input } from '@/components/ui/input';
import { MIN_SEARCH_LENGTH } from '@/constants/search';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useIsSignedIn } from '@/stores/auth-store';
import { cn } from '@/utils/cn';

const PAGE_SIZE = 25;

type DocumentationPageProps = {
  /** Slug of the asset whose docs are open (kept in the URL). */
  asset?: string;
  onSelect: (slug: string) => void;
};

/** Every asset that has documentation, and the selected asset's docs (FR-DOC-01, FR-NAV-01). */
export const DocumentationPage = ({ asset, onSelect }: DocumentationPageProps) => {
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(term.trim());
  const list = useAssets({
    hasDocs: true,
    search: debounced.length >= MIN_SEARCH_LENGTH ? debounced : undefined,
    sort: 'name',
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <div className="flex max-w-6xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">Documentation</h1>
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        {/* Below lg it is list or reader, one at a time; Back returns to the list. */}
        <aside
          className={cn('flex-col gap-3', asset ? 'hidden lg:flex' : 'flex')}
          aria-label="Documented assets"
        >
          <div className="relative">
            <Search
              className="text-muted-foreground absolute top-2.5 left-2.5 size-4"
              aria-hidden
            />
            <Input
              aria-label="Search documented assets"
              placeholder={`Search… (${MIN_SEARCH_LENGTH}+ characters)`}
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
          {list.isSuccess && list.data.items.length === 0 ? (
            <EmptyState title={debounced ? 'No matches' : 'No documentation yet'} />
          ) : null}
          {list.isSuccess && list.data.items.length > 0 ? (
            <>
              <ul className="flex flex-col gap-0.5">
                {list.data.items.map((a) => (
                  <li key={a.uid}>
                    <button
                      type="button"
                      aria-current={a.slug === asset ? 'true' : undefined}
                      onClick={() => onSelect(a.slug)}
                      className={cn(
                        'focus-visible:ring-ring/50 flex min-h-11 w-full flex-col justify-center rounded-md px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-[3px] lg:min-h-0',
                        a.slug === asset ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
                      )}
                    >
                      <span className="font-medium">{a.name}</span>
                      <span className="text-muted-foreground text-xs">{a.type.name}</span>
                    </button>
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
        </aside>
        <section
          aria-label="Documentation"
          className={cn('min-w-0', asset ? '' : 'hidden lg:block')}
        >
          {asset ? (
            <>
              <Link
                to="/documentation"
                className="text-primary focus-visible:ring-ring/50 mb-2 inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-medium outline-none hover:underline focus-visible:ring-[3px] lg:hidden"
              >
                <ArrowLeft className="size-4" aria-hidden /> All documentation
              </Link>
              <AssetDocsPanel slug={asset} />
            </>
          ) : (
            <EmptyState title="Choose an asset to read its documentation" />
          )}
        </section>
      </div>
    </div>
  );
};

const AssetDocsPanel = ({ slug }: { slug: string }) => {
  const signedIn = useIsSignedIn();
  const asset = useAsset(slug);
  const version = useVersion(asset.data?.uid, 'current', Boolean(asset.data?.currentVersion));

  if (asset.isPending) return <LoadingState />;
  if (asset.isError) return <ErrorState error={asset.error} onRetry={() => asset.refetch()} />;
  if (!asset.data.currentVersion) return <EmptyState title="No documentation yet" />;
  if (version.isPending) return <LoadingState />;
  if (version.isError)
    return <ErrorState error={version.error} onRetry={() => version.refetch()} />;

  return (
    <article className="flex flex-col gap-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold">{asset.data.name}</h2>
        <Link
          to="/assets/$slug"
          params={{ slug }}
          className="text-primary flex items-center gap-1 text-sm hover:underline"
        >
          <BookOpen className="size-4" aria-hidden /> Open asset (v{version.data.version})
        </Link>
      </header>
      <AssetDocs docs={version.data.docs} slug={slug} editable={signedIn} />
    </article>
  );
};
