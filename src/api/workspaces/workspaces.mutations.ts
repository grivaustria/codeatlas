import { useMutation, useQueryClient } from '@tanstack/react-query';
import { resetWorkspace, saveWorkspaceFiles, saveWorkspaceSession } from './workspaces.api';
import { workspaceKeys } from './workspaces.keys';
import type { Workspace, WorkspaceSaveInput, WorkspaceSessionInput } from './workspaces.types';

function useStoreWorkspace() {
  const queryClient = useQueryClient();
  return (workspace: Workspace) => {
    if (workspace.assetUid) {
      queryClient.setQueryData(workspaceKeys.forAsset(workspace.assetUid), workspace);
    }
  };
}

/** Saves the drafts (D-20). Versions are not touched, so no other cache changes. */
export function useSaveWorkspaceFiles() {
  const store = useStoreWorkspace();
  return useMutation({
    mutationFn: ({ uid, input }: { uid: string; input: WorkspaceSaveInput }) =>
      saveWorkspaceFiles(uid, input),
    onSuccess: store,
  });
}

/** UI state only (D-21): the cached workspace is not rewritten, the editor already holds it. */
export function useSaveWorkspaceSession() {
  return useMutation({
    mutationFn: ({ uid, input }: { uid: string; input: WorkspaceSessionInput }) =>
      saveWorkspaceSession(uid, input),
  });
}

/** Discards the drafts and copies the current version again. */
export function useResetWorkspace() {
  const store = useStoreWorkspace();
  return useMutation({ mutationFn: (uid: string) => resetWorkspace(uid), onSuccess: store });
}
