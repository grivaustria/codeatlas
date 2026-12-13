import type { ColumnDef, FilterOption } from './data-table.types';

/** A cell as plain text: the column's `text`, else the row's `key` field. Used by search, sort and export. */
export const cellText = <T>(row: T, column: ColumnDef<T>): string => {
  if (column.text) return column.text(row);
  const value = (row as Record<string, unknown>)[column.key];
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
};

export const toOption = (option: string | FilterOption): FilterOption =>
  typeof option === 'string' ? { value: option, label: option } : option;

/** Default row id: `id`, then `uid`, then the row's position. */
export const defaultRowId = <T>(row: T, index: number): string => {
  const record = row as Record<string, unknown>;
  const id = record.id ?? record.uid;
  return id === undefined || id === null ? String(index) : String(id);
};
