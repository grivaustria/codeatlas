import { createContext, useContext } from 'react';
import type { ActionDef, ColumnDef } from './data-table.types';

/** What the cells need; DataTables renders cells through portals, so they read it from context. */
export type TableContextValue<T> = {
  columns: ColumnDef<T>[];
  rowActions: ActionDef<T>[];
  getRowId: (row: T) => string;
  selected: ReadonlySet<string>;
  toggleRow: (row: T) => void;
  /** Rows on the current page, for the header checkbox. */
  pageRows: T[];
  togglePage: (checked: boolean) => void;
};

export const TableContext = createContext<TableContextValue<unknown> | null>(null);

export const useTableContext = <T>() => {
  const value = useContext(TableContext);
  if (!value) throw new Error('DataTable cells must render inside DataTable.');
  return value as unknown as TableContextValue<T>;
};
