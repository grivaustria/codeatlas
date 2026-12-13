import { useState } from 'react';
import { DEFAULT_PAGE_SIZE } from '@/constants/search';

/**
 * Page and page size in local state, for a list with nothing worth linking to (URL paging is the default,
 * recipes §2.2). The page goes back to 1 when anything in `resetDeps` changes or the page size changes.
 */
export const useTablePagination = (
  resetDeps: unknown[] = [],
  initialPageSize = DEFAULT_PAGE_SIZE
) => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const depsKey = JSON.stringify(resetDeps);
  const [seenKey, setSeenKey] = useState(depsKey);
  if (seenKey !== depsKey) {
    setSeenKey(depsKey);
    setPage(1);
  }
  const setPageSize = (size: number) => {
    setPageSizeState(size);
    setPage(1);
  };
  return { page, pageSize, setPage, setPageSize, params: { page, pageSize } };
};
