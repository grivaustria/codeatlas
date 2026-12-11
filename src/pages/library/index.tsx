import { Link } from '@tanstack/react-router';
import { Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAssets } from '@/api/assets';
import type { Visibility } from '@/api/assets';
import { useReferenceOptions } from '@/api/classification';
import { useTagOptions } from '@/api/tags';
import { AssetRows } from '@/components/shared/asset-rows';
import { Pager } from '@/components/shared/pager';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/state-views';
import { ExportButton } from '@/components/shared/export-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { MIN_SEARCH_LENGTH, DEFAULT_PAGE_SIZE } from '@/constants/search';
import { sectionByName } from '@/constants/library-sections';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useIsSignedIn } from '@/stores/auth-store';

/** Everything the list keeps in the URL, so it survives reloads and can be shared. */
export type LibrarySearch = {
  q?: string;
  category?: string;
  technology?: string;
  tag?: string;
  sort?: string;
  page?: number;
  visibility?: Visibility;
  archived?: boolean;
};

const SORTS = [
  { value: '-updatedAt', label: 'Recently updated' },
  { value: '-createdAt', label: 'Newest' },
  { value: 'name', label: 'Name A–Z' },
];

type LibraryPageProps = {
  section: string;
  search: LibrarySearch;
  onSearchChange: (patch: Partial<LibrarySearch>) => void;
};

export const LibraryPage = ({ section, search, onSearchChange }: LibraryPageProps) => {
  const meta = sectionByName(section);
  const signedIn = useIsSignedIn();
  const categories = useReferenceOptions('categories');
  const technologies = useReferenceOptions('technologies');
  const tags = useTagOptions();
  const [term, setTerm] = useState(search.q ?? '');
  const debounced = useDebouncedValue(term);

  useEffect(() => {
    const next = debounced.trim().length >= MIN_SEARCH_LENGTH ? debounced.trim() : undefined;
    if (next !== search.q) onSearchChange({ q: next, page: undefined });
  }, [debounced, search.q, onSearchChange]);

  const assets = useAssets(
    {
      type: meta?.typeCode,
      search: search.q,
      category: search.category,
      technology: search.technology,
      tag: search.tag,
      sort: search.sort ?? '-updatedAt',
      page: search.page ?? 1,
      pageSize: DEFAULT_PAGE_SIZE,
      visibility: signedIn ? search.visibility : undefined,
      isActive: signedIn && search.archived ? false : undefined,
    },
    Boolean(meta)
  );

  if (!meta) return <EmptyState title="This library section does not exist." />;

  return (
    <div className="flex max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold">{meta.label}</h1>
        {signedIn ? (
          <div className="flex flex-wrap items-start gap-2">
            <ExportButton
              label="Export this page"
              ariaLabel="Export this page: its assets as one ZIP"
              disabled={!assets.data?.items.length}
              target={{
                kind: 'collection',
                assetUids: assets.data?.items.map((asset) => asset.uid) ?? [],
              }}
            />
            <Button asChild>
              <Link to="/assets/new" search={{ type: meta.typeCode }}>
                <Plus aria-hidden /> New
              </Link>
            </Button>
          </div>
        ) : null}
      </div>

      <div className="grid gap-2 md:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <div className="relative">
          <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" aria-hidden />
          <Input
            aria-label="Search by name or summary"
            placeholder={`Search ${meta.label.toLowerCase()}… (${MIN_SEARCH_LENGTH}+ characters)`}
            className="pl-8"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>
        <NativeSelect
          aria-label="Category"
          value={search.category ?? ''}
          onChange={(e) =>
            onSearchChange({ category: e.target.value || undefined, page: undefined })
          }
        >
          <option value="">All categories</option>
          {categories.data?.items.map((c) => (
            <option key={c.uid} value={c.uid}>
              {c.parentName ? `${c.parentName} / ${c.name}` : c.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Technology"
          value={search.technology ?? ''}
          onChange={(e) =>
            onSearchChange({ technology: e.target.value || undefined, page: undefined })
          }
        >
          <option value="">All technologies</option>
          {technologies.data?.items.map((t) => (
            <option key={t.code} value={t.code}>
              {t.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Tag"
          value={search.tag ?? ''}
          onChange={(e) => onSearchChange({ tag: e.target.value || undefined, page: undefined })}
        >
          <option value="">All tags</option>
          {search.tag && !tags.data?.items.some((t) => t.slug === search.tag) ? (
            <option value={search.tag}>{search.tag}</option>
          ) : null}
          {tags.data?.items.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Sort"
          value={search.sort ?? '-updatedAt'}
          onChange={(e) => onSearchChange({ sort: e.target.value, page: undefined })}
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
      </div>

      {signedIn ? (
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <NativeSelect
            aria-label="Visibility"
            className="w-44"
            value={search.visibility ?? ''}
            onChange={(e) =>
              onSearchChange({
                visibility: (e.target.value || undefined) as Visibility | undefined,
                page: undefined,
              })
            }
          >
            <option value="">Public and private</option>
            <option value="Public">Public only</option>
            <option value="Private">Private only</option>
          </NativeSelect>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={Boolean(search.archived)}
              onChange={(e) =>
                onSearchChange({ archived: e.target.checked || undefined, page: undefined })
              }
            />
            Show archived
          </label>
        </div>
      ) : null}

      {assets.isPending ? <LoadingState /> : null}
      {assets.isError ? <ErrorState error={assets.error} onRetry={() => assets.refetch()} /> : null}
      {assets.isSuccess && assets.data.items.length === 0 ? (
        <EmptyState
          title={
            search.q || search.category || search.technology || search.tag
              ? 'No matches'
              : `No ${meta.label.toLowerCase()} yet`
          }
        >
          {signedIn ? 'Register one with the New button.' : null}
        </EmptyState>
      ) : null}
      {assets.isSuccess && assets.data.items.length > 0 ? (
        <>
          <AssetRows assets={assets.data.items} />
          <Pager
            page={assets.data.page}
            totalPages={assets.data.totalPages}
            totalCount={assets.data.totalCount}
            onPageChange={(page) => onSearchChange({ page })}
          />
        </>
      ) : null}
    </div>
  );
};
