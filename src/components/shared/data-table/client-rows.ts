import type { ColumnDef, TableFilters, TableSort } from './data-table.types';
import { cellText } from './table-text';

type ClientPipeline<T> = {
  rows: T[];
  columns: ColumnDef<T>[];
  term?: string;
  searchFields?: string[];
  filters?: TableFilters;
  sort?: TableSort;
};

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Search, filter and sort in the browser: only for the parts the server does not do. */
export const clientRows = <T>({
  rows,
  columns,
  term,
  searchFields,
  filters,
  sort,
}: ClientPipeline<T>) => {
  let result = rows;
  const needle = term?.trim().toLowerCase();
  if (needle) {
    const searched = columns.filter((c) =>
      searchFields ? searchFields.includes(c.key) : c.searchable !== false
    );
    result = result.filter((row) =>
      searched.some((c) => cellText(row, c).toLowerCase().includes(needle))
    );
  }
  if (filters) {
    Object.entries(filters).forEach(([key, values]) => {
      const column = columns.find((c) => c.key === key);
      if (!column || values.length === 0) return;
      result = result.filter((row) => values.includes(cellText(row, column)));
    });
  }
  const sortColumn = sort?.field ? columns.find((c) => c.key === sort.field) : undefined;
  if (sortColumn) {
    const factor = sort?.direction === 'desc' ? -1 : 1;
    result = [...result].sort(
      (a, b) => factor * collator.compare(cellText(a, sortColumn), cellText(b, sortColumn))
    );
  }
  return result;
};
