import { ENDPOINTS } from '@/constants/endpoints';
import type { Paged } from '../api-types';
import { apiPaged, apiRequest } from '../client';
import type { Asset, AssetInput, AssetListParams } from './assets.types';

// auth: true sends the token when signed in; anonymous callers get Public assets only (server-side).

export const listAssets = (
  params: AssetListParams,
  signal?: AbortSignal
): Promise<Paged<Asset>> => {
  return apiPaged<Asset>(ENDPOINTS.assets.list, { query: params, auth: true, signal });
};

export const getAsset = async (slugOrUid: string, signal?: AbortSignal): Promise<Asset> => {
  return (await apiRequest<Asset>(ENDPOINTS.assets.item(slugOrUid), { auth: true, signal })).data;
};

export const saveAsset = async (input: AssetInput, uid?: string): Promise<Asset> => {
  const path = uid ? ENDPOINTS.assets.item(uid) : ENDPOINTS.assets.list;
  return (await apiRequest<Asset>(path, { method: uid ? 'PUT' : 'POST', body: input, auth: true }))
    .data;
};

export const setAssetActive = async (uid: string, active: boolean): Promise<Asset> => {
  const path = `${ENDPOINTS.assets.item(uid)}/${active ? 'restore' : 'archive'}`;
  return (await apiRequest<Asset>(path, { method: 'POST', auth: true })).data;
};

export const setAssetTags = async (uid: string, tagUids: string[]): Promise<Asset> => {
  return (
    await apiRequest<Asset>(ENDPOINTS.assets.tags(uid), {
      method: 'PUT',
      body: { tagUids },
      auth: true,
    })
  ).data;
};

export const setAssetFavorite = async (uid: string, favorite: boolean): Promise<Asset> => {
  return (
    await apiRequest<Asset>(ENDPOINTS.assets.favorite(uid), {
      method: favorite ? 'PUT' : 'DELETE',
      auth: true,
    })
  ).data;
};

/** Counts one detail-page visit; returns the new count. */
export const recordAssetView = async (uid: string): Promise<number> => {
  return (await apiRequest<number>(ENDPOINTS.assets.view(uid), { method: 'POST', auth: true }))
    .data;
};
