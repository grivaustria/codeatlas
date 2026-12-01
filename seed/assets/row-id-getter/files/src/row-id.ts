export type RowIdGetter<T> = (row: T) => string;

/** Rows with a public `uid` (the usual API id). */
export const byUid = <T extends { uid: string }>(row: T): string => row.uid;

/** Rows identified by several fields, e.g. a join row: `byKeys('orderUid', 'lineNo')`. */
export function byKeys<T>(...keys: (keyof T)[]): RowIdGetter<T> {
  return (row) => keys.map((k) => String(row[k])).join(':');
}

/** Throws in development when two rows share an id (duplicate keys hide rows in React). */
export function assertUniqueIds<T>(rows: T[], getId: RowIdGetter<T>): void {
  const seen = new Set<string>();
  rows.forEach((row) => {
    const id = getId(row);
    if (seen.has(id)) throw new Error(`Duplicate row id "${id}".`);
    seen.add(id);
  });
}
