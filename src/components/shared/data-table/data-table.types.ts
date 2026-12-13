import type { ReactNode } from 'react';
import type { ButtonProps } from '@/components/ui/button';

/** The sorted column and its direction; `field: undefined` = the server's default order. */
export type TableSort = { field?: string; direction: 'asc' | 'desc' };

/** Checked filter values per column key. A column with nothing checked is absent or `[]`. */
export type TableFilters = Record<string, string[]>;

export type FilterOption = { value: string; label: string };

export type ColumnDef<T> = {
  /** Row field this column shows, and the key sent in `TableSort.field` / `TableFilters`. */
  key: string;
  /** Header text. */
  label: string;
  /** Cell content; defaults to the row's `key` field as text. */
  render?: (row: T) => ReactNode;
  /** Plain-text value for search, sort (client mode) and CSV / Excel / PDF export. */
  text?: (row: T) => string;
  /** Header click cycles asc → desc → none. In server mode, only for columns the endpoint can sort. */
  sortable?: boolean;
  /** Client mode: the search box looks in this column (default true). */
  searchable?: boolean;
  /** Shows a filter button in the header (and in the Filters menu in card view). */
  filterable?: boolean;
  /** Every possible value (never only the values on the loaded page). Plain strings use value = label. */
  filterOptions?: (string | FilterOption)[];
  /** Shown while `filterOptions` load on demand (see `onFilterOpen`). */
  filterOptionsLoading?: boolean;
  /** Replaces the checkbox list in the filter popover (a server-searched list for big sets). */
  renderFilter?: (selected: string[], onChange: (values: string[]) => void) => ReactNode;
  /** Leave the column out of exports (default: included). */
  exportable?: boolean;
  /** Extra classes for the column's cells. */
  className?: string;
};

export type ActionDef<T> = {
  /** Accessible name and tooltip. */
  title: string;
  icon: ReactNode;
  onClick: (row: T) => void;
  variant?: ButtonProps['variant'];
  /** `icon` (default) shows only the icon; anything else shows the title next to it. */
  size?: ButtonProps['size'];
  className?: string;
  /** Hide the action for this row. */
  show?: (row: T) => boolean;
  disabled?: (row: T) => boolean;
};

export type BulkActionDef<T> = {
  label: string;
  icon?: ReactNode;
  onClick: (rows: T[]) => void | Promise<void>;
  variant?: ButtonProps['variant'];
  /** Disable for the current selection (e.g. nothing to restore). */
  disabled?: (rows: T[]) => boolean;
};

export type ExportFormat = 'csv' | 'excel' | 'pdf';

export type ViewMode = 'table' | 'card';

export type DataTableProps<T> = {
  /** Client mode: every row. Controlled mode (`page` + `totalCount` + `onPageChange`): exactly one page. */
  data: T[];
  columns: ColumnDef<T>[];
  /** Stable id per row; selection keeps ids across pages. Default: `row.id ?? row.uid`. */
  getRowId?: (row: T) => string;
  /** Adds the Actions column (and the card footer actions). */
  rowActions?: ActionDef<T>[];
  /** Accessible name of the table, e.g. "Invoices". */
  caption?: string;

  // Paging: controlled when page + totalCount + onPageChange are given.
  page?: number;
  pageSize?: number;
  totalCount?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  /** First load: centred spinner inside the table / card container. */
  isLoading?: boolean;
  /** Refetch: rows dim, the pager stays mounted but disabled. */
  isFetching?: boolean;

  // Search
  searchTerm?: string;
  setSearchTerm?: (term: string) => void;
  searchPlaceholder?: string;
  /** The server searches: never re-filter the loaded page by the typed text. */
  serverSearch?: boolean;
  isSearching?: boolean;
  /** Client mode: limit the search to these column keys. Never with `serverSearch`. */
  searchFields?: string[];

  // Sort and filter: server mode when the handlers are given.
  sort?: TableSort;
  onSortChange?: (sort: TableSort) => void;
  filters?: TableFilters;
  onFiltersChange?: (filters: TableFilters) => void;
  /** A filter popover opened: load its options now (load on demand). */
  onFilterOpen?: (columnKey: string) => void;

  // Selection and bulk actions
  /** Adds the checkbox column; selection survives paging and switching views. */
  selectable?: boolean;
  bulkActions?: BulkActionDef<T>[];
  /** Controlled selection (ids). */
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;

  // Export
  /** Formats in the Export menu; `[]` or undefined hides it. Exports the selected rows, else the rows shown. */
  exportFormats?: ExportFormat[];
  /** File name without extension (default: the caption or "export"). */
  exportFileName?: string;

  // View modes
  /** Card content per row; giving it turns on the table / card toggle. */
  renderCard?: (row: T) => ReactNode;
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  defaultViewMode?: ViewMode;

  // Toolbar extras
  onAdd?: () => void;
  addButtonLabel?: string;
  /** Extra toolbar content (right side), e.g. a scope switch. */
  toolbarExtra?: ReactNode;
  emptyMessage?: string;
};
