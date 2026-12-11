import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assetKeys } from '../assets/assets.keys';
import { dashboardKeys } from '../dashboard/dashboard.keys';
import { versionKeys } from '../versions/versions.keys';
import {
  createScratch,
  createWorkspaceVersion,
  promoteScratch,
  renameScratch,
  resetWorkspace,
  setScratchActive,
  saveWorkspaceFiles,
  saveWorkspaceSession,
  setWorkspaceTemplate,
} from './workspaces.api';
import { workspaceKeys } from './workspaces.keys';
import type {
  PromoteInput,
  ScratchCreateInput,
  Workspace,
  WorkspaceSaveInput,
  WorkspaceSessionInput,
  WorkspaceVersionInput,
} from './workspaces.types';

const useStoreWorkspace = () => {
  const queryClient = useQueryClient();
  return (workspace: Workspace) => {
    if (workspace.assetUid) {
      queryClient.setQueryData(workspaceKeys.forAsset(workspace.assetUid), workspace);
    }
    queryClient.setQueryData(workspaceKeys.item(workspace.uid), workspace);
  };
};

/** Saves the drafts (D-20). Versions are not touched, so no other cache changes. */
export const useSaveWorkspaceFiles = () => {
  const store = useStoreWorkspace();
  return useMutation({
    mutationFn: ({ uid, input }: { uid: string; input: WorkspaceSaveInput }) =>
      saveWorkspaceFiles(uid, input),
    onSuccess: store,
  });
};

/** UI state only (D-21): the cached workspace is not rewritten, the editor already holds it. */
export const useSaveWorkspaceSession = () => {
  return useMutation({
    mutationFn: ({ uid, input }: { uid: string; input: WorkspaceSessionInput }) =>
      saveWorkspaceSession(uid, input),
  });
};

/** Sets the preview template (D-26); `null` lets the editor infer it. */
export const useSetWorkspaceTemplate = () => {
  const store = useStoreWorkspace();
  return useMutation({
    mutationFn: ({ uid, template }: { uid: string; template: Workspace['template'] }) =>
      setWorkspaceTemplate(uid, template),
    onSuccess: store,
  });
};

/** Discards the drafts and copies the current version again. */
export const useResetWorkspace = () => {
  const store = useStoreWorkspace();
  return useMutation({ mutationFn: (uid: string) => resetWorkspace(uid), onSuccess: store });
};

/** Creates a scratch project with its starter files (D-35). */
export const useCreateScratch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ScratchCreateInput) => createScratch(input),
    onSuccess: (workspace) => {
      queryClient.setQueryData(workspaceKeys.item(workspace.uid), workspace);
      return queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
    },
  });
};

export const useRenameScratch = () => {
  const queryClient = useQueryClient();
  const store = useStoreWorkspace();
  return useMutation({
    mutationFn: ({ uid, name }: { uid: string; name: string }) => renameScratch(uid, name),
    onSuccess: (workspace) => {
      store(workspace);
      return queryClient.invalidateQueries({ queryKey: workspaceKeys.scratch(false) });
    },
  });
};

export const useSetScratchActive = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uid, active }: { uid: string; active: boolean }) =>
      setScratchActive(uid, active),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: workspaceKeys.all }),
  });
};

/** Promotes a scratch project to an asset (D-36): the asset lists and workspaces change. */
export const usePromoteScratch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uid, input }: { uid: string; input: PromoteInput }) =>
      promoteScratch(uid, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: workspaceKeys.all }),
        queryClient.invalidateQueries({ queryKey: assetKeys.all }),
      ]),
  });
};

/**
 * Saves the drafts as the asset's next version (D-38). The workspace is refetched so the editor sees its new
 * base version; histories and asset metadata change too.
 */
export const useCreateWorkspaceVersion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uid, input }: { uid: string; input: WorkspaceVersionInput }) =>
      createWorkspaceVersion(uid, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: workspaceKeys.all }),
        queryClient.invalidateQueries({ queryKey: versionKeys.all }),
        queryClient.invalidateQueries({ queryKey: assetKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]),
  });
};
