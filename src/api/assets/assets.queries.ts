import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useIsSignedIn } from '@/stores/auth-store';
import { getAsset, listAssets } from './assets.api';
import { assetKeys } from './assets.keys';
import type { AssetListParams } from './assets.types';

export const useAssets = (params: AssetListParams, enabled = true) => {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: assetKeys.list(params, signedIn),
    queryFn: ({ signal }) => listAssets(params, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
};

export const useAsset = (slugOrUid: string | undefined) => {
  const signedIn = useIsSignedIn();
  return useQuery({
    queryKey: assetKeys.detail(slugOrUid ?? '', signedIn),
    queryFn: ({ signal }) => getAsset(slugOrUid!, signal),
    enabled: Boolean(slugOrUid),
  });
};
