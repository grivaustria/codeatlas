import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assetKeys } from '../assets/assets.keys';
import { dashboardKeys } from '../dashboard/dashboard.keys';
import { saveReference, setReferenceActive } from './classification.api';
import { classificationKeys } from './classification.keys';
import type { ReferenceInput, ReferenceKind } from './classification.types';

type SaveArgs<K extends ReferenceKind> = { input: ReferenceInput[K]; uid?: string };

export const useSaveReference = <K extends ReferenceKind>(kind: K) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ input, uid }: SaveArgs<K>) => saveReference(kind, input, uid),
    onSuccess: () => invalidate(queryClient, kind),
  });
};

export const useSetReferenceActive = <K extends ReferenceKind>(kind: K) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uid, active }: { uid: string; active: boolean }) =>
      setReferenceActive(kind, uid, active),
    onSuccess: () => invalidate(queryClient, kind),
  });
};

const invalidate = (queryClient: ReturnType<typeof useQueryClient>, kind: ReferenceKind) => {
  queryClient.invalidateQueries({ queryKey: classificationKeys.kind(kind) });
  // Names shown on assets and dashboard counts come from these lists.
  queryClient.invalidateQueries({ queryKey: assetKeys.all });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
};
