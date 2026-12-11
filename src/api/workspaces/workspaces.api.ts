import { ENDPOINTS } from '@/constants/endpoints';
import { apiRequest } from '../client';
import type { Asset } from '../assets/assets.types';
import type { VersionDetail } from '../versions/versions.types';
import type {
  PromoteInput,
  ScratchCreateInput,
  ScratchSummary,
  Workspace,
  WorkspaceVersionInput,
  WorkspaceSaveInput,
  WorkspaceSession,
  WorkspaceSessionInput,
} from './workspaces.types';

// Owner only: every call sends the token (drafts are never public).

/** Opens the asset's workspace, creating it from the current version on first use. */
export const openAssetWorkspace = async (assetUid: string): Promise<Workspace> => {
  return (
    await apiRequest<Workspace>(ENDPOINTS.assets.workspace(assetUid), {
      method: 'POST',
      auth: true,
    })
  ).data;
};

export const getWorkspace = async (uid: string, signal?: AbortSignal): Promise<Workspace> => {
  return (await apiRequest<Workspace>(ENDPOINTS.workspaces.item(uid), { auth: true, signal })).data;
};

export const saveWorkspaceFiles = async (
  uid: string,
  input: WorkspaceSaveInput
): Promise<Workspace> => {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.files(uid), {
      method: 'PUT',
      body: input,
      auth: true,
    })
  ).data;
};

export const saveWorkspaceSession = async (
  uid: string,
  input: WorkspaceSessionInput
): Promise<WorkspaceSession> => {
  return (
    await apiRequest<WorkspaceSession>(ENDPOINTS.workspaces.session(uid), {
      method: 'PUT',
      body: input,
      auth: true,
    })
  ).data;
};

export const setWorkspaceTemplate = async (
  uid: string,
  template: Workspace['template']
): Promise<Workspace> => {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.template(uid), {
      method: 'PUT',
      body: { template },
      auth: true,
    })
  ).data;
};

/** Scratch projects (D-35); `archived` lists archived ones instead. */
export const listScratch = async (
  archived: boolean,
  signal?: AbortSignal
): Promise<ScratchSummary[]> => {
  return (
    await apiRequest<ScratchSummary[]>(ENDPOINTS.workspaces.list, {
      query: { archived },
      auth: true,
      signal,
    })
  ).data;
};

export const createScratch = async (input: ScratchCreateInput): Promise<Workspace> => {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.list, {
      method: 'POST',
      body: input,
      auth: true,
    })
  ).data;
};

export const renameScratch = async (uid: string, name: string): Promise<Workspace> => {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.name(uid), {
      method: 'PUT',
      body: { name },
      auth: true,
    })
  ).data;
};

export const setScratchActive = async (uid: string, active: boolean): Promise<ScratchSummary> => {
  const path = active ? ENDPOINTS.workspaces.restore(uid) : ENDPOINTS.workspaces.archive(uid);
  return (await apiRequest<ScratchSummary>(path, { method: 'POST', auth: true })).data;
};

/** Registers a new asset from the saved scratch files (D-36); resolves with the asset. */
export const promoteScratch = async (uid: string, input: PromoteInput): Promise<Asset> => {
  return (
    await apiRequest<Asset>(ENDPOINTS.workspaces.promote(uid), {
      method: 'POST',
      body: input,
      auth: true,
    })
  ).data;
};

/** Saves the workspace's saved files as the asset's next version (D-38). */
export const createWorkspaceVersion = async (
  uid: string,
  input: WorkspaceVersionInput
): Promise<VersionDetail> => {
  return (
    await apiRequest<VersionDetail>(ENDPOINTS.workspaces.versions(uid), {
      method: 'POST',
      body: input,
      auth: true,
    })
  ).data;
};

export const resetWorkspace = async (uid: string): Promise<Workspace> => {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.reset(uid), { method: 'POST', auth: true })
  ).data;
};
