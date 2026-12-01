/** pluralize(1, 'file') → "1 file"; pluralize(3, 'entry', 'entries') → "3 entries". */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** "Ada Lovelace" → "AL", "plato" → "P"; at most `max` letters. */
export function initials(name: string, max = 2): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, max)
    .map((part) => part[0].toUpperCase())
    .join('');
}

/** "1,234.5" → 1234.5; "", "abc", "12abc" → null. Never NaN. */
export function parseNumber(text: string | null | undefined): number | null {
  const cleaned = (text ?? '').replace(/,/g, '').trim();
  if (cleaned === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}
