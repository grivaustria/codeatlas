import { useMutation, useQueryClient } from '@tanstack/react-query';
import { savePreviewDependency, setPreviewDependencyActive } from './preview.api';
import { previewKeys } from './preview.keys';
import type { PreviewDependencyInput } from './preview.types';

const useInvalidatePreview = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: previewKeys.all });
};

export const useSavePreviewDependency = () => {
  const invalidate = useInvalidatePreview();
  return useMutation({
    mutationFn: ({ input, uid }: { input: PreviewDependencyInput; uid?: string }) =>
      savePreviewDependency(input, uid),
    onSuccess: invalidate,
  });
};

export const useSetPreviewDependencyActive = () => {
  const invalidate = useInvalidatePreview();
  return useMutation({
    mutationFn: ({ uid, active }: { uid: string; active: boolean }) =>
      setPreviewDependencyActive(uid, active),
    onSuccess: invalidate,
  });
};
