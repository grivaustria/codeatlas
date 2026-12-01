import { infiniteQueryOptions } from '@tanstack/react-query';

export type PickerPage<T> = { items: T[]; page: number; totalPages: number };

/** Pair with a debounced search term; disable the query until the term is long enough. */
export function pickerOptions<T>(
  base: readonly unknown[],
  fetchPage: (search: string, page: number, signal: AbortSignal) => Promise<PickerPage<T>>,
  search: string,
  pageSize = 20
) {
  return infiniteQueryOptions({
    queryKey: [...base, 'picker', search, pageSize] as const,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => fetchPage(search, pageParam, signal),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    staleTime: 60_000,
  });
}

// const query = useInfiniteQuery({ ...pickerOptions(['customers'], fetchCustomerPage, debounced), enabled: debounced.length >= 2 });
// const options = query.data?.pages.flatMap((p) => p.items) ?? [];
