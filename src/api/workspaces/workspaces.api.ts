import { ENDPOINTS } from '@/constants/endpoints';
import { apiRequest } from '../client';
import type {
  Workspace,
  WorkspaceSaveInput,
  WorkspaceSession,
  WorkspaceSessionInput,
} from './workspaces.types';

// Owner only: every call sends the token (drafts are never public).

/** Opens the asset's workspace, creating it from the current version on first use. */
export async function openAssetWorkspace(assetUid: string): Promise<Workspace> {
  return (
    await apiRequest<Workspace>(ENDPOINTS.assets.workspace(assetUid), {
      method: 'POST',
      auth: true,
    })
  ).data;
}

export async function getWorkspace(uid: string, signal?: AbortSignal): Promise<Workspace> {
  return (await apiRequest<Workspace>(ENDPOINTS.workspaces.item(uid), { auth: true, signal })).data;
}

export async function saveWorkspaceFiles(
  uid: string,
  input: WorkspaceSaveInput
): Promise<Workspace> {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.files(uid), {
      method: 'PUT',
      body: input,
      auth: true,
    })
  ).data;
}

export async function saveWorkspaceSession(
  uid: string,
  input: WorkspaceSessionInput
): Promise<WorkspaceSession> {
  return (
    await apiRequest<WorkspaceSession>(ENDPOINTS.workspaces.session(uid), {
      method: 'PUT',
      body: input,
      auth: true,
    })
  ).data;
}

export async function setWorkspaceTemplate(
  uid: string,
  template: Workspace['template']
): Promise<Workspace> {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.template(uid), {
      method: 'PUT',
      body: { template },
      auth: true,
    })
  ).data;
}

export async function resetWorkspace(uid: string): Promise<Workspace> {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.reset(uid), { method: 'POST', auth: true })
  ).data;
}
