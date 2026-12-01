import { useInfiniteQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { useEffect, useId, useState } from 'react';

export type PickerOption = { value: string; label: string };

type Page = { items: PickerOption[]; page: number; totalPages: number };

type SearchablePickerProps = {
  label: string;
  /** Cache key prefix, e.g. ['customers', 'picker']. */
  queryKey: readonly unknown[];
  fetchPage: (search: string, page: number, signal: AbortSignal) => Promise<Page>;
  multiple?: boolean;
  value: PickerOption[];
  onChange: (value: PickerOption[]) => void;
  /** localStorage key for recent picks; omit to disable. */
  recentKey?: string;
};

const MAX_RECENT = 5;

function readRecent(key: string | undefined): PickerOption[] {
  if (!key) return [];
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]') as PickerOption[];
  } catch {
    return [];
  }
}

export function SearchablePicker({ label, queryKey, fetchPage, multiple = false, value, onChange, recentKey }: SearchablePickerProps) {
  const id = useId();
  const [term, setTerm] = useState('');
  const [search, setSearch] = useState('');
  const [recent, setRecent] = useState(() => readRecent(recentKey));

  useEffect(() => {
    const timer = setTimeout(() => setSearch(term.trim()), 300);
    return () => clearTimeout(timer);
  }, [term]);

  const pages = useInfiniteQuery({
    queryKey: [...queryKey, search],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => fetchPage(search, pageParam, signal),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
  const options = pages.data?.pages.flatMap((p) => p.items) ?? [];
  const selected = (o: PickerOption) => value.some((v) => v.value === o.value);

  const pick = (option: PickerOption) => {
    const next = multiple ? (selected(option) ? value.filter((v) => v.value !== option.value) : [...value, option]) : [option];
    onChange(next);
    if (!recentKey) return;
    const updated = [option, ...recent.filter((r) => r.value !== option.value)].slice(0, MAX_RECENT);
    setRecent(updated);
    try {
      localStorage.setItem(recentKey, JSON.stringify(updated));
    } catch {
      // Storage blocked: recent picks last for this page only.
    }
  };

  const list = (items: PickerOption[], title: string) => (
    <div>
      <p className="px-2 py-1 text-xs text-muted-foreground">{title}</p>
      <ul role="listbox" aria-multiselectable={multiple || undefined} aria-label={title}>
        {items.map((o) => (
          <li key={o.value} role="option" aria-selected={selected(o)} tabIndex={0}
            onClick={() => pick(o)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ' ? pick(o) : undefined)}
            className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent focus:bg-accent focus:outline-none">
            <Check aria-hidden className={`size-3.5 ${selected(o) ? '' : 'invisible'}`} />
            {o.label}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <input id={id} type="search" className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/30 aria-invalid:border-destructive" placeholder="Type to search…" value={term} onChange={(e) => setTerm(e.target.value)} />
      <div className="max-h-64 overflow-y-auto rounded-md border p-1">
        {!search && recent.length > 0 ? list(recent, 'Recent') : null}
        {pages.isPending ? <p className="p-2 text-sm text-muted-foreground">Loading…</p> : null}
        {pages.isError ? <p role="alert" className="p-2 text-sm text-destructive">Could not load options.</p> : null}
        {pages.isSuccess && options.length === 0 ? <p className="p-2 text-sm text-muted-foreground">No matches.</p> : null}
        {options.length > 0 ? list(options, search ? 'Matches' : 'All') : null}
        {pages.hasNextPage ? (
          <button type="button" className="inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:opacity-50 mt-1 w-full" disabled={pages.isFetchingNextPage} onClick={() => void pages.fetchNextPage()}>
            {pages.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
