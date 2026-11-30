import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { listReference } from './classification.api';
import { classificationKeys } from './classification.keys';
import type { ReferenceKind, ReferenceParams } from './classification.types';

export function useReferenceList<K extends ReferenceKind>(kind: K, params: ReferenceParams) {
  // The token changes what the API returns (archived rows), so it is part of the cache key.
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: [...classificationKeys.list(kind, params), signedIn],
    queryFn: ({ signal }) => listReference(kind, params, signal),
    placeholderData: keepPreviousData,
  });
}

/** Active options for selects and filters (first 100, in display order). */
export function useReferenceOptions<K extends ReferenceKind>(kind: K) {
  return useReferenceList(kind, { pageSize: 100 });
}
