import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Server sort field; omit for unsortable columns. */
  sortField?: string;
};

type DataTableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  rowId: (row: T) => string;
  /** "name" or "-name" (descending), as the API expects. */
  sort?: string;
  onSortChange: (sort: string) => void;
  caption: string;
};

function nextSort(current: string | undefined, field: string): string {
  if (current === field) return `-${field}`;
  return field;
}

export function DataTable<T>({ columns, rows, rowId, sort, onSortChange, caption }: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-muted/50 text-left">
          <tr>
            {columns.map((c) => {
              const active = sort === c.sortField || sort === `-${c.sortField}`;
              const descending = sort === `-${c.sortField}`;
              return (
                <th key={c.key} scope="col" aria-sort={active ? (descending ? 'descending' : 'ascending') : undefined} className="px-3 py-2 font-medium">
                  {c.sortField ? (
                    <button type="button" className="inline-flex items-center gap-1 hover:underline" onClick={() => onSortChange(nextSort(sort, c.sortField!))}>
                      {c.header}
                      {!active ? <ArrowUpDown aria-hidden className="size-3.5 text-muted-foreground" /> : descending ? <ArrowDown aria-hidden className="size-3.5" /> : <ArrowUp aria-hidden className="size-3.5" />}
                    </button>
                  ) : c.header}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={rowId(row)} className="hover:bg-muted/30">
              {columns.map((c) => <td key={c.key} className="px-3 py-2">{c.cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
