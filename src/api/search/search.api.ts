import { ENDPOINTS } from '@/constants/endpoints';
import { apiRequest } from '../client';
import type { SearchHit } from './search.types';

/** Names, summaries, tags and docs; visitors only get Public assets (server-side). */
export const searchAssets = async (q: string, signal?: AbortSignal): Promise<SearchHit[]> => {
  return (await apiRequest<SearchHit[]>(ENDPOINTS.search, { query: { q }, auth: true, signal }))
    .data;
};
