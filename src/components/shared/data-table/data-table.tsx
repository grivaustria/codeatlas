import { useMemo, useState } from 'react';
import { Pager } from '@/components/shared/pager';
import { DEFAULT_PAGE_SIZE, MIN_SEARCH_LENGTH } from '@/constants/search';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import { BulkBar } from './bulk-bar';
import { CardView } from './card-view';
import { clientRows } from './client-rows';
import type {
  DataTableProps,
  ExportFormat,
  TableFilters,
  TableSort,
  ViewMode,
} from './data-table.types';
import { exportRows } from './export-table';
import { TableContext, type TableContextValue } from './table-context';
import { TableToolbar } from './table-toolbar';
import { TableView } from './table-view';
import { defaultRowId } from './table-text';

const NO_SORT: TableSort = { field: undefined, direction: 'asc' };
const FORMAT_NAMES: Record<ExportFormat, string> = { csv: 'CSV', excel: 'Excel', pdf: 'PDF' };

/**
 * The standard list: DataTables (datatables.net) table with header sort and filters, an optional Actions
 * column, checkbox selection with bulk actions, CSV / Excel / PDF export, a table / card view toggle, rows per
 * page (10 by default) and the range + jump-box pager.
 *
 * Controlled mode (`page` + `totalCount` + `onPageChange`): `data` is one server page. `onSortChange` /
 * `onFiltersChange` / `serverSearch` hand sorting, filtering and search to the server. Anything not handed
 * over runs in the browser on `data` (client mode pages `data` itself).
 */
export const DataTable = <T,>(props: DataTableProps<T>) => {
  const { data, columns, rowActions = [], selectable = false, bulkActions = [] } = props;
  const controlled =
    props.page !== undefined && props.totalCount !== undefined && Boolean(props.onPageChange);
  const getRowId = props.getRowId ?? ((row: T) => defaultRowId(row, data.indexOf(row)));

  const [localTerm, setLocalTerm] = useState('');
  const [localSort, setLocalSort] = useState<TableSort>(NO_SORT);
  const [localFilters, setLocalFilters] = useState<TableFilters>({});
  const [localPage, setLocalPage] = useState(1);
  const [localSize, setLocalSize] = useState(props.pageSize ?? DEFAULT_PAGE_SIZE);
  const [localIds, setLocalIds] = useState<string[]>([]);
  const [knownRows, setKnownRows] = useState<Map<string, T>>(() => new Map());
  const [localMode, setLocalMode] = useState<ViewMode>(props.defaultViewMode ?? 'table');
  const [exporting, setExporting] = useState(false);

  const term = props.searchTerm ?? localTerm;
  const setTerm = props.setSearchTerm ?? setLocalTerm;
  const sort = props.sort ?? localSort;
  const filters = props.filters ?? localFilters;
  const resetLocalPage = () => {
    if (!controlled) setLocalPage(1);
  };
  const changeSort = (next: TableSort) => {
    if (props.onSortChange) props.onSortChange(next);
    else setLocalSort(next);
    resetLocalPage();
  };
  const changeFilter = (key: string, values: string[]) => {
    const next = { ...filters, [key]: values };
    if (values.length === 0) delete next[key];
    if (props.onFiltersChange) props.onFiltersChange(next);
    else setLocalFilters(next);
    resetLocalPage();
  };

  const visible = useMemo(
    () =>
      clientRows({
        rows: data,
        columns,
        // Client search waits for MIN_SEARCH_LENGTH like the server does.
        term: props.serverSearch || term.trim().length < MIN_SEARCH_LENGTH ? undefined : term,
        searchFields: props.searchFields,
        filters: props.onFiltersChange ? undefined : filters,
        sort: props.onSortChange ? undefined : sort,
      }),
    [
      data,
      columns,
      props.serverSearch,
      term,
      props.searchFields,
      props.onFiltersChange,
      filters,
      props.onSortChange,
      sort,
    ]
  );

  const pageSize = props.pageSize ?? localSize;
  const totalCount = controlled ? props.totalCount! : visible.length;
  const totalPages = Math.max(Math.ceil(totalCount / pageSize), 1);
  const page = controlled ? props.page! : Math.min(localPage, totalPages);
  const pageRows = controlled ? visible : visible.slice((page - 1) * pageSize, page * pageSize);
  const onPageSizeChange =
    props.onPageSizeChange ??
    (controlled
      ? undefined
      : (size: number) => {
          setLocalSize(size);
          setLocalPage(1);
        });

  const ids = props.selectedIds ?? localIds;
  const selected = new Set(ids);
  const setIds = (next: string[], rows: T[]) => {
    setKnownRows((known) => {
      const copy = new Map(known);
      rows.forEach((row) => copy.set(getRowId(row), row));
      return copy;
    });
    if (!props.selectedIds) setLocalIds(next);
    props.onSelectionChange?.(next);
  };
  const selectedRows = ids
    .map((id) => knownRows.get(id) ?? data.find((row) => getRowId(row) === id))
    .filter((row): row is T => row !== undefined);

  const context: TableContextValue<T> = {
    columns,
    rowActions,
    getRowId,
    selected,
    pageRows,
    toggleRow: (row) => {
      const id = getRowId(row);
      setIds(selected.has(id) ? ids.filter((x) => x !== id) : [...ids, id], [row]);
    },
    togglePage: (checked) => {
      const pageIds = pageRows.map(getRowId);
      setIds(
        checked
          ? [...ids, ...pageIds.filter((id) => !selected.has(id))]
          : ids.filter((id) => !pageIds.includes(id)),
        pageRows
      );
    },
  };

  const canCard = Boolean(props.renderCard);
  const mode: ViewMode = canCard ? (props.viewMode ?? localMode) : 'table';
  const changeMode = (next: ViewMode) => {
    if (!props.viewMode) setLocalMode(next);
    props.onViewModeChange?.(next);
  };

  const exportScope = selectedRows.length
    ? `${selectedRows.length} selected ${selectedRows.length === 1 ? 'row' : 'rows'}`
    : controlled
      ? `Rows on this page (${pageRows.length})`
      : `All matching rows (${visible.length})`;
  const runExport = async (format: ExportFormat) => {
    const rows = selectedRows.length ? selectedRows : controlled ? pageRows : visible;
    const name = props.exportFileName ?? props.caption ?? 'export';
    setExporting(true);
    try {
      await exportRows(format, rows, columns, name, props.caption);
      showSuccessToast(
        `Exported ${rows.length} ${rows.length === 1 ? 'row' : 'rows'} as ${FORMAT_NAMES[format]}`
      );
    } catch (error) {
      showErrorToast(`The ${FORMAT_NAMES[format]} export failed`, error);
    } finally {
      setExporting(false);
    }
  };

  const isLoading = Boolean(props.isLoading);
  const isFetching = Boolean(props.isFetching) && !isLoading;
  const emptyMessage = props.emptyMessage ?? 'No records found.';
  const showSearch = Boolean(props.setSearchTerm) || !props.serverSearch;

  return (
    <TableContext.Provider value={context as TableContextValue<unknown>}>
      <div className="flex flex-col gap-3">
        <TableToolbar
          search={
            showSearch
              ? {
                  term,
                  onChange: (value) => {
                    setTerm(value);
                    resetLocalPage();
                  },
                  placeholder:
                    props.searchPlaceholder ?? `Search (min. ${MIN_SEARCH_LENGTH} characters)`,
                  busy: props.isSearching,
                }
              : undefined
          }
          viewMode={mode}
          onViewModeChange={canCard ? changeMode : undefined}
          exportFormats={props.exportFormats ?? []}
          exporting={exporting}
          exportScope={exportScope}
          onExport={(format) => void runExport(format)}
          columns={columns}
          sort={sort}
          onSortChange={changeSort}
          filters={filters}
          onFilterChange={changeFilter}
          onFilterOpen={props.onFilterOpen}
          onAdd={props.onAdd}
          addButtonLabel={props.addButtonLabel}
          extra={props.toolbarExtra}
        />
        {selectable ? (
          <BulkBar rows={selectedRows} actions={bulkActions} onClear={() => setIds([], [])} />
        ) : null}
        {mode === 'card' && props.renderCard ? (
          <CardView
            rows={pageRows}
            renderCard={props.renderCard}
            selectable={selectable}
            isLoading={isLoading}
            isFetching={isFetching}
            emptyMessage={emptyMessage}
          />
        ) : (
          <TableView
            rows={pageRows}
            columns={columns}
            selectable={selectable}
            hasActions={rowActions.length > 0}
            sort={sort}
            onSortChange={changeSort}
            filters={filters}
            onFilterChange={changeFilter}
            onFilterOpen={props.onFilterOpen}
            caption={props.caption}
            isLoading={isLoading}
            isFetching={isFetching}
            emptyMessage={emptyMessage}
          />
        )}
        <Pager
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={pageSize}
          onPageSizeChange={onPageSizeChange}
          onPageChange={controlled ? props.onPageChange! : setLocalPage}
          disabled={isFetching}
        />
      </div>
    </TableContext.Provider>
  );
};
