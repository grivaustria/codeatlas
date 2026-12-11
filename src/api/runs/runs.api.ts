import { ENDPOINTS } from '@/constants/endpoints';
import { apiRequest } from '../client';
import type { Run, RunAvailability } from './runs.types';

/** Queues a run of the workspace's saved files (D-47); the worker runs it in a container. */
export const startWorkspaceRun = async (workspaceUid: string): Promise<Run> => {
  return (
    await apiRequest<Run>(ENDPOINTS.workspaces.runs(workspaceUid), { method: 'POST', auth: true })
  ).data;
};

/** Anonymous: whether this deployment runs code on the server at all (D-58). */
export const getRunAvailability = async (signal?: AbortSignal): Promise<RunAvailability> => {
  return (await apiRequest<RunAvailability>(ENDPOINTS.runs.availability, { signal })).data;
};

export const getRun = async (uid: string, signal?: AbortSignal): Promise<Run> => {
  return (await apiRequest<Run>(ENDPOINTS.runs.item(uid), { auth: true, signal })).data;
};

export const cancelRun = async (uid: string): Promise<Run> => {
  return (await apiRequest<Run>(ENDPOINTS.runs.cancel(uid), { method: 'POST', auth: true })).data;
};
