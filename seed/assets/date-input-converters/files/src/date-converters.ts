const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as `YYYY-MM-DD` (never via toISOString, which converts to UTC). */
export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `YYYY-MM-DD` → a Date at local midnight; null when malformed or impossible (e.g. 2026-02-30). */
export function fromDateKey(key: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key ?? '');
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** Value for `<input type="date">` from an API date or timestamp; '' when empty. */
export function toDateInput(value: string | null | undefined): string {
  if (!value) return '';
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : toDateKey(new Date(value));
}

/** `<input type="date">` value → API date (`YYYY-MM-DD`) or null. */
export function fromDateInput(value: string): string | null {
  return fromDateKey(value) ? value : null;
}

/** Whole days from `a` to `b` by calendar date (daylight-saving safe). */
export function daysBetween(a: string, b: string): number {
  const [x, y] = [fromDateKey(a), fromDateKey(b)];
  if (!x || !y) return NaN;
  return Math.round((Date.UTC(y.getFullYear(), y.getMonth(), y.getDate()) - Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())) / 86_400_000);
}
