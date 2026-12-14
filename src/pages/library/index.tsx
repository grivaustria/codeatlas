import { Link, useNavigate } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAssets, useSetAssetActive } from '@/api/assets';
import type { Asset, Visibility } from '@/api/assets';
import { useReferenceOptions } from '@/api/classification';
import { useDownloadExport } from '@/api/import-export';
import { useTagOptions } from '@/api/tags';
import type { TableFilters, TableSort, ViewMode } from '@/components/shared/data-table';
import { EmptyState, ErrorState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import { DEFAULT_PAGE_SIZE, MIN_SEARCH_LENGTH } from '@/constants/search';
import { sectionByName } from '@/constants/library-sections';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useIsPhone } from '@/hooks/use-media-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { tryCatch } from '@/utils/try-catch';
import { AssetList } from './_components/asset-list';

/** Everything the list keeps in the URL, so it survives reloads and can be shared. */
export type LibrarySearch = {
  q?: string;
  category?: string;
  technology?: string;
  tag?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
  view?: ViewMode;
  visibility?: Visibility;
  archived?: boolean;
};

const DEFAULT_SORT = '-updatedAt';

/** `-name` ↔ { field: 'name', direction: 'desc' }; no sort = the API's default (recently updated). */
const toTableSort = (sort: string | undefined): TableSort => {
  if (!sort || sort === DEFAULT_SORT) return { field: undefined, direction: 'asc' };
  return sort.startsWith('-')
    ? { field: sort.slice(1), direction: 'desc' }
    : { field: sort, direction: 'asc' };
};

const fromTableSort = (sort: TableSort): string | undefined => {
  if (!sort.field) return undefined;
  return sort.direction === 'desc' ? `-${sort.field}` : sort.field;
};

const lastOf = (values: string[] | undefined) =>
  values && values.length > 0 ? values[values.length - 1] : undefined;

type LibraryPageProps = {
  section: string;
  search: LibrarySearch;
  onSearchChange: (patch: Partial<LibrarySearch>) => void;
};

export const LibraryPage = ({ section, search, onSearchChange }: LibraryPageProps) => {
  const meta = sectionByName(section);
  const signedIn = useIsSignedIn();
  const navigate = useNavigate();
  // A table is hard to scan on a phone: cards there, the table elsewhere (design guideline §9).
  const defaultView: ViewMode = useIsPhone() ? 'card' : 'table';
  const categories = useReferenceOptions('categories');
  const technologies = useReferenceOptions('technologies');
  const tags = useTagOptions();
  const setActive = useSetAssetActive();
  const download = useDownloadExport();
  const [term, setTerm] = useState(search.q ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const debounced = useDebouncedValue(term);
  const query = debounced.trim().length >= MIN_SEARCH_LENGTH ? debounced.trim() : undefined;

  useEffect(() => {
    if (query !== search.q) onSearchChange({ q: query, page: undefined });
  }, [query, search.q, onSearchChange]);

  const pageSize = search.pageSize ?? DEFAULT_PAGE_SIZE;
  const assets = useAssets(
    {
      type: meta?.typeCode,
      search: search.q,
      category: search.category,
      technology: search.technology,
      tag: search.tag,
      sort: search.sort ?? DEFAULT_SORT,
      page: search.page ?? 1,
      pageSize,
      visibility: signedIn ? search.visibility : undefined,
      isActive: signedIn && search.archived ? false : undefined,
    },
    Boolean(meta)
  );

  if (!meta) return <EmptyState title="This library section does not exist." />;

  const filters: TableFilters = {
    ...(search.technology ? { technology: [search.technology] } : {}),
    ...(search.category ? { category: [search.category] } : {}),
    ...(search.tag ? { tags: search.tag.split(',') } : {}),
    ...(search.visibility || search.archived
      ? {
          status: [search.visibility, search.archived ? 'Archived' : undefined].filter(
            (v): v is string => Boolean(v)
          ),
        }
      : {}),
  };

  // The API filters one category and one technology at a time: the latest checked option wins.
  const changeFilters = (next: TableFilters) => {
    const status = next.status ?? [];
    const visibilities = status.filter((s) => s === 'Public' || s === 'Private');
    onSearchChange({
      technology: lastOf(next.technology),
      category: lastOf(next.category),
      tag: next.tags?.length ? next.tags.join(',') : undefined,
      visibility: visibilities.length === 1 ? (visibilities[0] as Visibility) : undefined,
      archived: status.includes('Archived') || undefined,
      page: undefined,
    });
  };

  const changeActive = async (rows: Asset[], active: boolean) => {
    const targets = rows.filter((a) => a.isActive !== active);
    if (targets.length === 0) return;
    const what = targets.length === 1 ? `“${targets[0].name}”` : `${targets.length} assets`;
    await tryCatch(
      () => Promise.all(targets.map((a) => setActive.mutateAsync({ uid: a.uid, active }))),
      {
        success: `${active ? 'Restored' : 'Archived'} ${what}.`,
        error: `Couldn't ${active ? 'restore' : 'archive'} ${what}.`,
        onSuccess: () => setSelectedIds([]),
      }
    );
  };

  const downloadZip = async (rows: Asset[]) => {
    await tryCatch(
      () => download.mutateAsync({ kind: 'collection', assetUids: rows.map((a) => a.uid) }),
      {
        success: `Downloaded ${rows.length} ${rows.length === 1 ? 'asset' : 'assets'} as a ZIP.`,
        error: "Couldn't prepare the ZIP.",
      }
    );
  };

  const narrowed = Boolean(
    search.q || search.category || search.technology || search.tag || search.visibility
  );
  const label = meta.label.toLowerCase();

  return (
    <div className="flex max-w-6xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold">{meta.label}</h1>
        {signedIn ? (
          <Button asChild>
            <Link to="/assets/new" search={{ type: meta.typeCode }}>
              <Plus aria-hidden /> New
            </Link>
          </Button>
        ) : null}
      </div>

      {assets.isError ? <ErrorState error={assets.error} onRetry={() => assets.refetch()} /> : null}

      <AssetList
        label={meta.label}
        assets={assets.data?.items ?? []}
        signedIn={signedIn}
        searchTerm={term}
        setSearchTerm={setTerm}
        isSearching={term.trim() !== debounced.trim() || (assets.isFetching && Boolean(search.q))}
        sort={toTableSort(search.sort)}
        onSortChange={(sort) => onSearchChange({ sort: fromTableSort(sort), page: undefined })}
        filters={filters}
        onFiltersChange={changeFilters}
        categoryOptions={(categories.data?.items ?? []).map((c) => ({
          value: c.uid,
          label: c.parentName ? `${c.parentName} / ${c.name}` : c.name,
        }))}
        technologyOptions={(technologies.data?.items ?? []).map((t) => ({
          value: t.code,
          label: t.name,
        }))}
        tagOptions={(tags.data?.items ?? []).map((t) => ({ value: t.slug, label: t.name }))}
        optionsLoading={categories.isPending || technologies.isPending || tags.isPending}
        isLoading={assets.isPending}
        isFetching={assets.isFetching}
        page={assets.data?.page ?? search.page ?? 1}
        pageSize={pageSize}
        totalCount={assets.data?.totalCount ?? 0}
        onPageChange={(page) => onSearchChange({ page })}
        onPageSizeChange={(size) => onSearchChange({ pageSize: size, page: undefined })}
        viewMode={search.view ?? defaultView}
        onViewModeChange={(view) =>
          onSearchChange({ view: view === defaultView ? undefined : view })
        }
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        emptyMessage={
          narrowed
            ? 'No matches. Try another search or clear a filter.'
            : `No ${label} yet.${signedIn ? ' Register one with the New button.' : ''}`
        }
        onView={(asset) => navigate({ to: '/assets/$slug', params: { slug: asset.slug } })}
        onEditDetails={(asset) =>
          navigate({ to: '/assets/$slug/edit', params: { slug: asset.slug } })
        }
        onSetActive={changeActive}
        onDownloadZip={downloadZip}
      />
    </div>
  );
};
