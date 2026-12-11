import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assetKeys } from '../assets/assets.keys';
import { dashboardKeys } from '../dashboard/dashboard.keys';
import { searchKeys } from '../search/search.keys';
import { saveTag, setTagActive } from './tags.api';
import { tagKeys } from './tags.keys';
import type { TagInput } from './tags.types';

const useInvalidateTags = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: tagKeys.all });
    // Tag names show on asset rows and detail pages.
    queryClient.invalidateQueries({ queryKey: assetKeys.all });
    queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    queryClient.invalidateQueries({ queryKey: searchKeys.all });
  };
};

export const useSaveTag = () => {
  const invalidate = useInvalidateTags();
  return useMutation({
    mutationFn: ({ input, uid }: { input: TagInput; uid?: string }) => saveTag(input, uid),
    onSuccess: invalidate,
  });
};

export const useSetTagActive = () => {
  const invalidate = useInvalidateTags();
  return useMutation({
    mutationFn: ({ uid, active }: { uid: string; active: boolean }) => setTagActive(uid, active),
    onSuccess: invalidate,
  });
};
