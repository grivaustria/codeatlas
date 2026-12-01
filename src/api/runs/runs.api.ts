import { ENDPOINTS } from '@/constants/endpoints';
import { apiRequest } from '../client';
import type { Run } from './runs.types';

/** Queues a run of the workspace's saved files (D-47); the worker runs it in a container. */
export async function startWorkspaceRun(workspaceUid: string): Promise<Run> {
  return (
    await apiRequest<Run>(ENDPOINTS.workspaces.runs(workspaceUid), { method: 'POST', auth: true })
  ).data;
}

export async function getRun(uid: string, signal?: AbortSignal): Promise<Run> {
  return (await apiRequest<Run>(ENDPOINTS.runs.item(uid), { auth: true, signal })).data;
}

export async function cancelRun(uid: string): Promise<Run> {
  return (await apiRequest<Run>(ENDPOINTS.runs.cancel(uid), { method: 'POST', auth: true })).data;
}
