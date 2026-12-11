import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { searchAssets } from './search.api';
import { searchKeys } from './search.keys';

export const useSearch = (q: string, enabled = true) => {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: searchKeys.query(q, signedIn),
    queryFn: ({ signal }) => searchAssets(q, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
};
