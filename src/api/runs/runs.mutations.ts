import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cancelRun, startWorkspaceRun } from './runs.api';
import { runKeys } from './runs.keys';

export const useStartWorkspaceRun = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (workspaceUid: string) => startWorkspaceRun(workspaceUid),
    onSuccess: (run) => queryClient.setQueryData(runKeys.item(run.uid), run),
  });
};

export const useCancelRun = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uid: string) => cancelRun(uid),
    onSuccess: (run) => {
      queryClient.setQueryData(runKeys.item(run.uid), run);
      queryClient.invalidateQueries({ queryKey: runKeys.all });
    },
  });
};
