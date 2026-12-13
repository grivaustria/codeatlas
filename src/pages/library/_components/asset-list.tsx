import { Link } from '@tanstack/react-router';
import { Archive, ArchiveRestore, Download, Eye, Lock, Pencil } from 'lucide-react';
import type { Asset } from '@/api/assets';
import DataTable, {
  type ActionDef,
  type BulkActionDef,
  type ColumnDef,
  type FilterOption,
  type TableFilters,
  type TableSort,
  type ViewMode,
} from '@/components/shared/data-table';
import { TagChips } from '@/components/shared/tag-chips';
import { Badge } from '@/components/ui/badge';

const STATUS_OPTIONS = ['Public', 'Private', 'Archived'];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

const updatedOf = (asset: Asset) => asset.updatedAt ?? asset.createdAt;

const StatusBadges = ({ asset }: { asset: Asset }) => (
  <div className="flex flex-wrap gap-1">
    {asset.visibility === 'Private' ? (
      <Badge variant="muted" title="Private: only you can see it">
        <Lock className="size-3" aria-hidden /> Private
      </Badge>
    ) : (
      <Badge variant="success">Public</Badge>
    )}
    {!asset.isActive ? <Badge variant="muted">Archived</Badge> : null}
  </div>
);

const NameCell = ({ asset }: { asset: Asset }) => (
  <div className="min-w-0">
    <Link to="/assets/$slug" params={{ slug: asset.slug }} className="font-medium hover:underline">
      {asset.name}
    </Link>
    <p className="text-muted-foreground line-clamp-1 text-sm">{asset.summary}</p>
  </div>
);

const AssetCard = ({ asset, signedIn }: { asset: Asset; signedIn: boolean }) => (
  <div className="flex flex-col gap-2">
    <NameCell asset={asset} />
    <div className="flex flex-wrap items-center gap-1.5">
      {asset.technology ? <Badge variant="outline">{asset.technology.name}</Badge> : null}
      {asset.category ? <Badge variant="outline">{asset.category.name}</Badge> : null}
      {signedIn ? <StatusBadges asset={asset} /> : null}
    </div>
    <TagChips tags={asset.tags} typeCode={asset.type.code} />
    <p className="text-muted-foreground text-xs">Updated {formatDate(updatedOf(asset))}</p>
  </div>
);

type AssetListProps = {
  label: string;
  assets: Asset[];
  signedIn: boolean;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  isSearching: boolean;
  sort: TableSort;
  onSortChange: (sort: TableSort) => void;
  filters: TableFilters;
  onFiltersChange: (filters: TableFilters) => void;
  categoryOptions: FilterOption[];
  technologyOptions: FilterOption[];
  tagOptions: FilterOption[];
  optionsLoading: boolean;
  isLoading: boolean;
  isFetching: boolean;
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  emptyMessage: string;
  onView: (asset: Asset) => void;
  onEditDetails: (asset: Asset) => void;
  onSetActive: (assets: Asset[], active: boolean) => Promise<void>;
  onDownloadZip: (assets: Asset[]) => Promise<void>;
};

/** One library section as a DataTable: header sort and filters, actions, selection, export, cards. */
export const AssetList = (props: AssetListProps) => {
  const { signedIn, categoryOptions, technologyOptions, tagOptions, optionsLoading } = props;

  const columns: ColumnDef<Asset>[] = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (asset) => <NameCell asset={asset} />,
      text: (asset) => asset.name,
    },
    {
      key: 'technology',
      label: 'Technology',
      filterable: true,
      filterOptions: technologyOptions,
      filterOptionsLoading: optionsLoading,
      render: (asset) =>
        asset.technology ? <Badge variant="outline">{asset.technology.name}</Badge> : '—',
      text: (asset) => asset.technology?.name ?? '',
    },
    {
      key: 'category',
      label: 'Category',
      filterable: true,
      filterOptions: categoryOptions,
      filterOptionsLoading: optionsLoading,
      render: (asset) => asset.category?.name ?? '—',
      text: (asset) => asset.category?.name ?? '',
    },
    {
      key: 'tags',
      label: 'Tags',
      filterable: true,
      filterOptions: tagOptions,
      filterOptionsLoading: optionsLoading,
      className: 'min-w-60',
      render: (asset) => <TagChips tags={asset.tags} typeCode={asset.type.code} max={3} />,
      text: (asset) => asset.tags.map((t) => t.name).join(', '),
    },
    ...(signedIn
      ? [
          {
            key: 'status',
            label: 'Status',
            filterable: true,
            filterOptions: STATUS_OPTIONS,
            render: (asset: Asset) => <StatusBadges asset={asset} />,
            text: (asset: Asset) =>
              [asset.visibility, asset.isActive ? '' : 'Archived'].filter(Boolean).join(', '),
          },
        ]
      : []),
    {
      key: 'updatedAt',
      label: 'Updated',
      sortable: true,
      className: 'whitespace-nowrap',
      render: (asset) => formatDate(updatedOf(asset)),
      text: (asset) => formatDate(updatedOf(asset)),
    },
  ];

  const actions: ActionDef<Asset>[] = signedIn
    ? [
        { title: 'View', icon: <Eye aria-hidden />, onClick: props.onView },
        { title: 'Edit details', icon: <Pencil aria-hidden />, onClick: props.onEditDetails },
        {
          title: 'Archive',
          icon: <Archive aria-hidden />,
          onClick: (asset) => void props.onSetActive([asset], false),
          show: (asset) => asset.isActive,
        },
        {
          title: 'Restore',
          icon: <ArchiveRestore aria-hidden />,
          onClick: (asset) => void props.onSetActive([asset], true),
          show: (asset) => !asset.isActive,
        },
      ]
    : [];

  const bulkActions: BulkActionDef<Asset>[] = [
    { label: 'Download ZIP', icon: <Download aria-hidden />, onClick: props.onDownloadZip },
    {
      label: 'Archive',
      icon: <Archive aria-hidden />,
      onClick: (assets) => props.onSetActive(assets, false),
      disabled: (assets) => !assets.some((a) => a.isActive),
    },
    {
      label: 'Restore',
      icon: <ArchiveRestore aria-hidden />,
      onClick: (assets) => props.onSetActive(assets, true),
      disabled: (assets) => !assets.some((a) => !a.isActive),
    },
  ];

  return (
    <DataTable<Asset>
      caption={props.label}
      data={props.assets}
      columns={columns}
      getRowId={(asset) => asset.uid}
      rowActions={actions}
      searchTerm={props.searchTerm}
      setSearchTerm={props.setSearchTerm}
      searchPlaceholder={`Search ${props.label.toLowerCase()} by name or summary`}
      serverSearch
      isSearching={props.isSearching}
      sort={props.sort}
      onSortChange={props.onSortChange}
      filters={props.filters}
      onFiltersChange={props.onFiltersChange}
      isLoading={props.isLoading}
      isFetching={props.isFetching}
      page={props.page}
      pageSize={props.pageSize}
      totalCount={props.totalCount}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      selectable={signedIn}
      bulkActions={signedIn ? bulkActions : []}
      selectedIds={props.selectedIds}
      onSelectionChange={props.onSelectionChange}
      exportFormats={['csv', 'excel', 'pdf']}
      exportFileName={`codeatlas-${props.label.toLowerCase().replace(/\s+/g, '-')}`}
      renderCard={(asset) => <AssetCard asset={asset} signedIn={signedIn} />}
      viewMode={props.viewMode}
      onViewModeChange={props.onViewModeChange}
      emptyMessage={props.emptyMessage}
    />
  );
};
