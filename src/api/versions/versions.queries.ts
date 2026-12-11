import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { compareVersions, getVersion, listVersions } from './versions.api';
import { versionKeys } from './versions.keys';
import type { VersionListParams } from './versions.types';

export const useVersions = (assetUid: string | undefined, params: VersionListParams) => {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: versionKeys.list(assetUid ?? '', params, signedIn),
    queryFn: ({ signal }) => listVersions(assetUid!, params, signal),
    placeholderData: keepPreviousData,
    enabled: Boolean(assetUid),
  });
};

/** One version with its files, docs, examples and dependencies; `current` by default. */
export const useVersion = (assetUid: string | undefined, version = 'current', enabled = true) => {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: versionKeys.detail(assetUid ?? '', version, signedIn),
    queryFn: ({ signal }) => getVersion(assetUid!, version, signal),
    enabled: Boolean(assetUid) && enabled,
  });
};

/** The entries that differ between two versions (D-42); disabled until both are chosen and differ. */
export const useVersionCompare = (assetUid: string | undefined, from: string, to: string) => {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: versionKeys.compare(assetUid ?? '', from, to, signedIn),
    queryFn: ({ signal }) => compareVersions(assetUid!, from, to, signal),
    enabled: Boolean(assetUid) && Boolean(from) && Boolean(to) && from !== to,
  });
};
