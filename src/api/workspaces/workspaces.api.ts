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

/** Scratch projects (D-35); `archived` lists archived ones instead. */
export async function listScratch(
  archived: boolean,
  signal?: AbortSignal
): Promise<ScratchSummary[]> {
  return (
    await apiRequest<ScratchSummary[]>(ENDPOINTS.workspaces.list, {
      query: { archived },
      auth: true,
      signal,
    })
  ).data;
}

export async function createScratch(input: ScratchCreateInput): Promise<Workspace> {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.list, {
      method: 'POST',
      body: input,
      auth: true,
    })
  ).data;
}

export async function renameScratch(uid: string, name: string): Promise<Workspace> {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.name(uid), {
      method: 'PUT',
      body: { name },
      auth: true,
    })
  ).data;
}

export async function setScratchActive(uid: string, active: boolean): Promise<ScratchSummary> {
  const path = active ? ENDPOINTS.workspaces.restore(uid) : ENDPOINTS.workspaces.archive(uid);
  return (await apiRequest<ScratchSummary>(path, { method: 'POST', auth: true })).data;
}

/** Registers a new asset from the saved scratch files (D-36); resolves with the asset. */
export async function promoteScratch(uid: string, input: PromoteInput): Promise<Asset> {
  return (
    await apiRequest<Asset>(ENDPOINTS.workspaces.promote(uid), {
      method: 'POST',
      body: input,
      auth: true,
    })
  ).data;
}

/** Saves the workspace's saved files as the asset's next version (D-38). */
export async function createWorkspaceVersion(
  uid: string,
  input: WorkspaceVersionInput
): Promise<VersionDetail> {
  return (
    await apiRequest<VersionDetail>(ENDPOINTS.workspaces.versions(uid), {
      method: 'POST',
      body: input,
      auth: true,
    })
  ).data;
}

export async function resetWorkspace(uid: string): Promise<Workspace> {
  return (
    await apiRequest<Workspace>(ENDPOINTS.workspaces.reset(uid), { method: 'POST', auth: true })
  ).data;
}
