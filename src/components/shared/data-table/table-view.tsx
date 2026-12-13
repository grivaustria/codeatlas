import type { AjaxData, Api, Config } from 'datatables.net';
import { Loader2 } from 'lucide-react';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { EmptyState } from '@/components/shared/state-views';
import { cn } from '@/utils/cn';
import { ColumnFilter } from './column-filter';
import type { ColumnDef, TableFilters, TableSort } from './data-table.types';
import { DataTableReact } from './dt-lib';
import { RowActions } from './row-actions';
import { useTableContext } from './table-context';
import { cellText } from './table-text';

type TableViewProps<T> = {
  rows: T[];
  columns: ColumnDef<T>[];
  selectable: boolean;
  hasActions: boolean;
  sort: TableSort;
  onSortChange: (sort: TableSort) => void;
  filters: TableFilters;
  onFilterChange: (key: string, values: string[]) => void;
  onFilterOpen?: (key: string) => void;
  caption?: string;
  isLoading: boolean;
  isFetching: boolean;
  emptyMessage: string;
};

type HeaderSlot = { id: string; node: HTMLElement; kind: 'select' | 'filter'; key?: string };

const SELECT_KEY = '__select';
const ACTIONS_KEY = '__actions';

const sameSort = (a: TableSort, b: TableSort) =>
  (a.field ?? null) === (b.field ?? null) && (!a.field || a.direction === b.direction);

/** Column keys in DataTables order: the checkbox column, the data columns, then Actions. */
const columnKeys = <T,>(columns: ColumnDef<T>[], selectable: boolean, hasActions: boolean) => [
  ...(selectable ? [SELECT_KEY] : []),
  ...columns.map((c) => c.key),
  ...(hasActions ? [ACTIONS_KEY] : []),
];

const ValueCell = <T,>({ row, columnKey }: { row: T; columnKey: string }) => {
  const { columns } = useTableContext<T>();
  const column = columns.find((c) => c.key === columnKey);
  if (!column) return null;
  return <>{column.render ? column.render(row) : cellText(row, column)}</>;
};

const SelectCell = <T,>({ row }: { row: T }) => {
  const { selected, toggleRow, getRowId } = useTableContext<T>();
  return (
    <input
      type="checkbox"
      aria-label="Select row"
      className="accent-primary size-4 cursor-pointer align-middle"
      checked={selected.has(getRowId(row))}
      onChange={() => toggleRow(row)}
    />
  );
};

const ActionsCell = <T,>({ row }: { row: T }) => {
  const { rowActions } = useTableContext<T>();
  return <RowActions row={row} actions={rowActions} />;
};

const SelectAll = <T,>() => {
  const { selected, pageRows, togglePage, getRowId } = useTableContext<T>();
  const count = pageRows.filter((row) => selected.has(getRowId(row))).length;
  return (
    <input
      type="checkbox"
      aria-label="Select all rows on this page"
      className="accent-primary size-4 cursor-pointer align-middle"
      disabled={pageRows.length === 0}
      checked={pageRows.length > 0 && count === pageRows.length}
      ref={(el) => {
        if (el) el.indeterminate = count > 0 && count < pageRows.length;
      }}
      onChange={(e) => togglePage(e.target.checked)}
    />
  );
};

/**
 * The table view: DataTables renders the table (header sort cycle asc → desc → none, ARIA sort state) and
 * React renders every cell through the wrapper's portals. DataTables runs in server-side mode with a local
 * ajax function, so it never sorts or pages by itself: it reports the order and shows exactly `rows`.
 */
export const TableView = <T,>(props: TableViewProps<T>) => {
  const { rows, columns, selectable, hasActions, sort, filters, caption } = props;
  const { isLoading, isFetching, emptyMessage } = props;
  const tableRef = useRef<ComponentRef<typeof DataTableReact>>(null);
  const live = useRef({ rows, sort, onSortChange: props.onSortChange, keys: [] as string[] });
  const [headerSlots, setHeaderSlots] = useState<HeaderSlot[]>([]);
  const keys = columnKeys(columns, selectable, hasActions);
  // A different column set needs a new DataTables instance (its columns are fixed at init).
  const signature = [
    ...keys,
    ...columns.map((c) => `${c.sortable ? 's' : ''}${c.filterable ? 'f' : ''}`),
  ].join('|');

  useEffect(() => {
    live.current = { rows, sort, onSortChange: props.onSortChange, keys };
  });

  const ajax = (request: AjaxData, callback: (data: unknown) => void) => {
    const { rows: current, sort: currentSort, onSortChange, keys: currentKeys } = live.current;
    const order = request.order?.find((o) => o.dir === 'asc' || o.dir === 'desc');
    const next: TableSort = order
      ? { field: currentKeys[order.column], direction: order.dir as 'asc' | 'desc' }
      : { field: undefined, direction: 'asc' };
    if (!sameSort(next, currentSort)) onSortChange(next);
    callback({
      draw: request.draw,
      recordsTotal: current.length,
      recordsFiltered: current.length,
      data: current,
    });
  };

  const initialOrder = sort.field && keys.includes(sort.field);
  const options: Config = {
    serverSide: true,
    ajax: ajax as Config['ajax'],
    paging: false,
    searching: false,
    info: false,
    autoWidth: false,
    processing: false,
    order: initialOrder ? [[keys.indexOf(sort.field!), sort.direction]] : [],
    layout: { topStart: null, topEnd: null, bottomStart: null, bottomEnd: null },
    language: { emptyTable: ' ', zeroRecords: ' ' },
    columns: keys.map((key) => {
      const column = columns.find((c) => c.key === key);
      return {
        data: null,
        name: key,
        title: column?.label ?? (key === ACTIONS_KEY ? 'Actions' : ''),
        orderable: Boolean(column?.sortable),
        orderSequence: ['asc', 'desc', ''],
        className: cn(
          key === SELECT_KEY && 'dt-select-cell',
          key === ACTIONS_KEY && 'dt-actions-cell',
          column?.className
        ),
      };
    }),
  };

  const slots = Object.fromEntries(
    keys.map((key, index) => [
      index,
      (_data: unknown, type: string, row: T): ReactNode | string => {
        if (type !== 'display') {
          const column = columns.find((c) => c.key === key);
          return column ? cellText(row, column) : '';
        }
        if (key === SELECT_KEY) return <SelectCell row={row} />;
        if (key === ACTIONS_KEY) return <ActionsCell row={row} />;
        return <ValueCell row={row} columnKey={key} />;
      },
    ])
  );

  // After (re)initialisation: name the table and add the select-all and filter controls to the header.
  useEffect(() => {
    const api: Api | null | undefined = tableRef.current?.dt();
    if (!api) return;
    if (caption) api.table().node().setAttribute('aria-label', caption);
    const slotsFound: HeaderSlot[] = [];
    live.current.keys.forEach((key, index) => {
      const column = columns.find((c) => c.key === key);
      if (key !== SELECT_KEY && !column?.filterable) return;
      const header = api.column(index).header();
      const host = header.querySelector('.dt-column-header') ?? header;
      const node = document.createElement('span');
      node.className = key === SELECT_KEY ? 'dt-select-all' : 'dt-column-filter';
      // DataTables picks the column to sort from the closest [data-dt-column]; an empty one means "none",
      // so clicks and Enter inside these controls never sort the column.
      node.setAttribute('data-dt-column', '');
      host.appendChild(node);
      slotsFound.push({
        id: `${signature}-${key}`,
        node,
        kind: key === SELECT_KEY ? 'select' : 'filter',
        key,
      });
    });
    setHeaderSlots(slotsFound);
    return () => slotsFound.forEach((slot) => slot.node.remove());
    // Only a new column set re-creates the header controls; their content updates through React.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  // New rows or an outside sort change (URL, card view): sync DataTables' order, then redraw.
  useEffect(() => {
    const api: Api | null | undefined = tableRef.current?.dt();
    if (!api) return;
    const currentKeys = live.current.keys;
    const wanted = sort.field && currentKeys.includes(sort.field);
    const actual = (api.order() as [number, string][]).filter(([, dir]) => dir);
    const same = wanted
      ? actual.length === 1 &&
        actual[0][0] === currentKeys.indexOf(sort.field!) &&
        actual[0][1] === sort.direction
      : actual.length === 0;
    if (!same) api.order(wanted ? [[currentKeys.indexOf(sort.field!), sort.direction]] : []);
    api.draw(false);
  }, [rows, sort.field, sort.direction]);

  const showOverlay = isLoading || isFetching || rows.length === 0;
  return (
    <div className="relative rounded-lg border">
      <div
        className={cn(
          'overflow-x-auto transition-opacity',
          isFetching && !isLoading && 'opacity-60',
          (isLoading || rows.length === 0) && 'dt-is-empty'
        )}
        aria-busy={isLoading || isFetching}
      >
        <DataTableReact
          key={signature}
          ref={tableRef}
          className="dataTable app-data-table"
          options={options}
          slots={slots}
        />
      </div>
      {showOverlay ? (
        <div className="pointer-events-none absolute inset-x-0 top-11 bottom-0 flex items-center justify-center">
          {isLoading || isFetching ? (
            <span
              role="status"
              className="text-muted-foreground bg-background/80 flex items-center gap-2 rounded-md px-3 py-2 text-sm"
            >
              <Loader2 className="size-5 animate-spin" aria-hidden />
              {isLoading ? 'Loading…' : 'Updating…'}
            </span>
          ) : (
            <EmptyState title={emptyMessage} />
          )}
        </div>
      ) : null}
      {headerSlots.map((slot) => {
        if (slot.kind === 'select') return createPortal(<SelectAll<T> />, slot.node, slot.id);
        // Between a column-set change and the header rebuild, a slot can name a column that is gone.
        const column = columns.find((c) => c.key === slot.key);
        if (!column) return null;
        return createPortal(
          <ColumnFilter
            column={column}
            selected={filters[column.key] ?? []}
            onChange={(values) => props.onFilterChange(column.key, values)}
            onOpen={props.onFilterOpen}
          />,
          slot.node,
          slot.id
        );
      })}
    </div>
  );
};
