export type Option = { value: string; label: string };

type BuildOptions<T> = {
  value: (item: T) => string;
  label: (item: T) => string;
  /** Sort by label (locale-aware). Default true. */
  sort?: boolean;
  /** Adds `{ value: '', label: empty }` first, e.g. "All" or "None". */
  empty?: string;
};

export function toOptions<T>(items: readonly T[], { value, label, sort = true, empty }: BuildOptions<T>): Option[] {
  const options = items.map((item) => ({ value: value(item), label: label(item) }));
  if (sort) options.sort((a, b) => a.label.localeCompare(b.label));
  return empty === undefined ? options : [{ value: '', label: empty }, ...options];
}

/** The label for `value`, or `fallback` (default: the value itself). */
export function optionLabel(options: readonly Option[], value: string | null | undefined, fallback?: string): string {
  if (value === null || value === undefined || value === '') return fallback ?? '';
  return options.find((o) => o.value === value)?.label ?? fallback ?? value;
}
