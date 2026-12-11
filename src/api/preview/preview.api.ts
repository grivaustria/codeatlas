import { ENDPOINTS } from '@/constants/endpoints';
import { apiRequest } from '../client';
import type { PreviewDependency, PreviewDependencyInput } from './preview.types';

// auth: true sends the token when signed in: the owner also sees archived entries; visitors get active ones.

export const listPreviewDependencies = async (
  template: string | undefined,
  signal?: AbortSignal
): Promise<PreviewDependency[]> => {
  return (
    await apiRequest<PreviewDependency[]>(ENDPOINTS.previewDependencies.list, {
      query: template ? { template } : undefined,
      auth: true,
      signal,
    })
  ).data;
};

export const savePreviewDependency = async (
  input: PreviewDependencyInput,
  uid?: string
): Promise<PreviewDependency> => {
  return (
    await apiRequest<PreviewDependency>(
      uid ? ENDPOINTS.previewDependencies.item(uid) : ENDPOINTS.previewDependencies.list,
      { method: uid ? 'PUT' : 'POST', body: input, auth: true }
    )
  ).data;
};

export const setPreviewDependencyActive = async (
  uid: string,
  active: boolean
): Promise<PreviewDependency> => {
  const action = active ? 'restore' : 'archive';
  return (
    await apiRequest<PreviewDependency>(`${ENDPOINTS.previewDependencies.item(uid)}/${action}`, {
      method: 'POST',
      auth: true,
    })
  ).data;
};
