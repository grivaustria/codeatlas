import { useMutation, useQueryClient } from '@tanstack/react-query';
import { classificationKeys } from '../classification/classification.keys';
import { dashboardKeys } from '../dashboard/dashboard.keys';
import { saveAsset, setAssetActive } from './assets.api';
import { assetKeys } from './assets.keys';
import type { AssetInput } from './assets.types';

function useInvalidateLibrary() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: assetKeys.all });
    queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    // Category asset counts change with assets.
    queryClient.invalidateQueries({ queryKey: classificationKeys.kind('categories') });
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
