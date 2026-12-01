/** How exact a date is: a full day, a month, or only a year. */
export type DatePrecision = 'day' | 'month' | 'year';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type Parts = { year: number; month: number; day: number };

function parts(iso: string): Parts {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month: month || 1, day: day || 1 };
}

/** Today in the user's time zone, as an ISO date (`2026-11-24`). */
export function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** `2026-11-24` → "Nov 24, 2026" (day), "Nov 2026" (month) or "2026" (year). */
export function formatDate(iso: string, precision: DatePrecision = 'day'): string {
  const { year, month, day } = parts(iso);
  if (precision === 'year') return String(year);
  const name = MONTHS[month - 1] ?? '';
  return precision === 'month' ? `${name} ${year}` : `${name} ${day}, ${year}`;
}

/** "Nov 24, 2026 – Present"; an empty end means "Present". */
export function formatPeriod(startDate: string, endDate: string | null, precision: DatePrecision): string {
  const end = endDate ? formatDate(endDate, precision) : 'Present';
  return `${formatDate(startDate, precision)} – ${end}`;
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

function daysBetween(start: Parts, end: Parts): number {
  const ms = Date.UTC(end.year, end.month - 1, end.day) - Date.UTC(start.year, start.month - 1, start.day);
  return Math.round(ms / 86_400_000);
}

/** Whole months from start to end; at month precision both ends count ("May – Nov" = 7). */
function monthsBetween(start: Parts, end: Parts, precision: DatePrecision): number {
  const months = (end.year - start.year) * 12 + (end.month - start.month);
  if (precision === 'month') return months + 1;
  return end.day >= start.day ? months : months - 1;
}

/**
 * How long a period lasted: "1 yr 2 mos", "7 mos", "4 yrs" or "6 days". An empty end counts up to
 * `today`. Returns "" when the end is before the start.
 */
export function formatDuration(
  startDate: string,
  endDate: string | null,
  precision: DatePrecision,
  today: string = todayIso()
): string {
  const start = parts(startDate);
  const end = parts(endDate ?? today);
  if (precision === 'year') return plural(Math.max(end.year - start.year, 1), 'yr');

  const months = monthsBetween(start, end, precision);
  if (months < 0) return '';
  if (months === 0) {
    const days = daysBetween(start, end) + 1;
    return days > 0 ? plural(days, 'day') : '';
  }

  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years ? plural(years, 'yr') : '', rest ? plural(rest, 'mo') : ''].filter(Boolean).join(' ');
}

/** "Nov 24, 2026 – Present · 6 days". */
export function formatPeriodWithDuration(startDate: string, endDate: string | null, precision: DatePrecision): string {
  const period = formatPeriod(startDate, endDate, precision);
  const duration = formatDuration(startDate, endDate, precision);
  return duration ? `${period} · ${duration}` : period;
}

/** True once the expiry date has passed; the expiry day itself still counts as valid. */
export function isExpired(expiresOn: string | null, today: string = todayIso()): boolean {
  return expiresOn !== null && expiresOn < today;
}
