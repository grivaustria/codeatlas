import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { listLicenses, listReference } from './classification.api';
import { classificationKeys } from './classification.keys';
import type { ReferenceKind, ReferenceParams } from './classification.types';

export const useReferenceList = <K extends ReferenceKind>(kind: K, params: ReferenceParams) => {
  // The token changes what the API returns (archived rows), so it is part of the cache key.
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: [...classificationKeys.list(kind, params), signedIn],
    queryFn: ({ signal }) => listReference(kind, params, signal),
    placeholderData: keepPreviousData,
  });
};

/** Active options for selects and filters (first 100, in display order). */
export const useReferenceOptions = <K extends ReferenceKind>(kind: K) => {
  return useReferenceList(kind, { pageSize: 100 });
};

/** The licences an asset can carry (seeded reference data; rarely changes). */
export const useLicenseOptions = () => {
  return useQuery({
    queryKey: classificationKeys.licenses(),
    queryFn: ({ signal }) => listLicenses(signal),
    staleTime: 60 * 60 * 1000,
  });
};
