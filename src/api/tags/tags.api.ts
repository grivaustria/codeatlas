import { ENDPOINTS } from '@/constants/endpoints';
import type { Paged } from '../api-types';
import { apiPaged, apiRequest } from '../client';
import type { Tag, TagInput, TagListParams } from './tags.types';

export const listTags = (params: TagListParams, signal?: AbortSignal): Promise<Paged<Tag>> => {
  return apiPaged<Tag>(ENDPOINTS.tags.list, { query: params, auth: true, signal });
};

export const saveTag = async (input: TagInput, uid?: string): Promise<Tag> => {
  const path = uid ? ENDPOINTS.tags.item(uid) : ENDPOINTS.tags.list;
  return (await apiRequest<Tag>(path, { method: uid ? 'PUT' : 'POST', body: input, auth: true }))
    .data;
};

export const setTagActive = async (uid: string, active: boolean): Promise<Tag> => {
  const path = `${ENDPOINTS.tags.item(uid)}/${active ? 'restore' : 'archive'}`;
  return (await apiRequest<Tag>(path, { method: 'POST', auth: true })).data;
};
