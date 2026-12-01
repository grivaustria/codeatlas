import { keepPreviousData, queryOptions } from '@tanstack/react-query';

export type PagedParams = { page?: number; pageSize?: number; sort?: string; search?: string };
export type Paged<T> = { items: T[]; page: number; pageSize: number; totalCount: number; totalPages: number };

/**
 * One factory per resource: `pagedListOptions(['suppliers'], listSuppliers)`. The key holds every
 * parameter, so each page and filter combination is cached separately.
 */
export function pagedListOptions<T, P extends PagedParams>(
  base: readonly unknown[],
  fetcher: (params: P, signal: AbortSignal) => Promise<Paged<T>>
) {
  return (params: P) =>
    queryOptions({
      queryKey: [...base, 'list', params] as const,
      queryFn: ({ signal }) => fetcher(params, signal),
      placeholderData: keepPreviousData,
      staleTime: 30_000,
    });
}

// const supplierList = pagedListOptions(['suppliers'], listSuppliers);
// const query = useQuery(supplierList({ page, search }));
// await queryClient.prefetchQuery(supplierList({ page: page + 1, search }));
