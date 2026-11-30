import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { getVersion, listVersions } from './versions.api';
import { versionKeys } from './versions.keys';
import type { VersionListParams } from './versions.types';

export function useVersions(assetUid: string | undefined, params: VersionListParams) {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: versionKeys.list(assetUid ?? '', params, signedIn),
    queryFn: ({ signal }) => listVersions(assetUid!, params, signal),
    placeholderData: keepPreviousData,
    enabled: Boolean(assetUid),
  });
}

/** One version with its files, docs, examples and dependencies; `current` by default. */
export function useVersion(assetUid: string | undefined, version = 'current', enabled = true) {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: versionKeys.detail(assetUid ?? '', version, signedIn),
    queryFn: ({ signal }) => getVersion(assetUid!, version, signal),
    enabled: Boolean(assetUid) && enabled,
  });
}
