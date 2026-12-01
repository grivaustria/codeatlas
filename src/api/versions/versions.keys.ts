import type { VersionListParams } from './versions.types';

export const versionKeys = {
  all: ['versions'] as const,
  asset: (assetUid: string) => [...versionKeys.all, assetUid] as const,
  list: (assetUid: string, params: VersionListParams, signedIn: boolean) =>
    [...versionKeys.asset(assetUid), 'list', params, signedIn] as const,
  detail: (assetUid: string, version: string, signedIn: boolean) =>
    [...versionKeys.asset(assetUid), 'detail', version, signedIn] as const,
  compare: (assetUid: string, from: string, to: string, signedIn: boolean) =>
    [...versionKeys.asset(assetUid), 'compare', from, to, signedIn] as const,
};
