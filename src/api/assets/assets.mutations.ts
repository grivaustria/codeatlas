import { useMutation, useQueryClient } from '@tanstack/react-query';
import { classificationKeys } from '../classification/classification.keys';
import { dashboardKeys } from '../dashboard/dashboard.keys';
import { searchKeys } from '../search/search.keys';
import { tagKeys } from '../tags/tags.keys';
import {
  recordAssetView,
  saveAsset,
  setAssetActive,
  setAssetFavorite,
  setAssetTags,
} from './assets.api';
import { assetKeys } from './assets.keys';
import type { AssetInput } from './assets.types';

function useInvalidateLibrary() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: assetKeys.all });
    queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    // Category asset counts change with assets.
    queryClient.invalidateQueries({ queryKey: classificationKeys.kind('categories') });
    queryClient.invalidateQueries({ queryKey: tagKeys.all });
    queryClient.invalidateQueries({ queryKey: searchKeys.all });
  };
}

export function useSaveAsset() {
  const invalidate = useInvalidateLibrary();
  return useMutation({
    mutationFn: ({ input, uid }: { input: AssetInput; uid?: string }) => saveAsset(input, uid),
    onSuccess: invalidate,
  });
}

export function useSetAssetActive() {
  const invalidate = useInvalidateLibrary();
  return useMutation({
    mutationFn: ({ uid, active }: { uid: string; active: boolean }) => setAssetActive(uid, active),
    onSuccess: invalidate,
  });
}

export function useSetAssetTags() {
  const invalidate = useInvalidateLibrary();
  return useMutation({
    mutationFn: ({ uid, tagUids }: { uid: string; tagUids: string[] }) =>
      setAssetTags(uid, tagUids),
    onSuccess: invalidate,
  });
}

export function useSetAssetFavorite() {
  const invalidate = useInvalidateLibrary();
  return useMutation({
    mutationFn: ({ uid, favorite }: { uid: string; favorite: boolean }) =>
      setAssetFavorite(uid, favorite),
    onSuccess: invalidate,
  });
}

/** Fire-and-forget view ping (D-12). Refreshes the dashboard's frequently-accessed list only. */
export function useRecordAssetView() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uid: string) => recordAssetView(uid),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
  });
}
