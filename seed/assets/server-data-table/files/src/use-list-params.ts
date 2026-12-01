import { useCallback, useMemo } from 'react';

export type ListParams = { q?: string; sort?: string; page?: number; [filter: string]: string | number | undefined };

/**
 * List parameters kept in the URL query string, so lists survive reloads and can be shared.
 * Router-agnostic: pass your router's current search object and a navigate function.
 */
export function useListParams(search: ListParams, navigate: (next: ListParams) => void) {
  const params = useMemo(() => ({ page: 1, ...search }), [search]);
  /** Merges a patch; any change other than the page goes back to page 1. */
  const update = useCallback(
    (patch: ListParams) => navigate({ ...search, ...patch, page: 'page' in patch ? patch.page : undefined }),
    [search, navigate]
  );
  return [params, update] as const;
}
