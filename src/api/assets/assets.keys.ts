import type { AssetListParams } from './assets.types';

export const assetKeys = {
  all: ['assets'] as const,
  list: (params: AssetListParams, signedIn: boolean) =>
    [...assetKeys.all, 'list', params, signedIn] as const,
  detail: (slugOrUid: string, signedIn: boolean) =>
    [...assetKeys.all, 'detail', slugOrUid, signedIn] as const,
};
