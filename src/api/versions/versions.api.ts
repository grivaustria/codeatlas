import { ENDPOINTS } from '@/constants/endpoints';
import type { Paged } from '../api-types';
import { apiPaged, apiRequest } from '../client';
import type {
  VersionDetail,
  VersionInput,
  RestoreInput,
  VersionDiffEntry,
  VersionListParams,
  VersionSummary,
} from './versions.types';

// auth: true sends the token when signed in; visitors only reach Public assets (server-side).

export const listVersions = (
  assetUid: string,
  params: VersionListParams,
  signal?: AbortSignal
): Promise<Paged<VersionSummary>> => {
  return apiPaged<VersionSummary>(ENDPOINTS.assets.versions(assetUid), {
    query: params,
    auth: true,
    signal,
  });
};

/** `version` is a semantic version or `current`. */
export const getVersion = async (
  assetUid: string,
  version: string,
  signal?: AbortSignal
): Promise<VersionDetail> => {
  return (
    await apiRequest<VersionDetail>(ENDPOINTS.assets.version(assetUid, version), {
      auth: true,
      signal,
    })
  ).data;
};

export const createVersion = async (
  assetUid: string,
  input: VersionInput
): Promise<VersionDetail> => {
  return (
    await apiRequest<VersionDetail>(ENDPOINTS.assets.versions(assetUid), {
      method: 'POST',
      body: input,
      auth: true,
    })
  ).data;
};

/** Copies `version` into a new current version (D-41). */
export const restoreVersion = async (
  assetUid: string,
  version: string,
  input: RestoreInput
): Promise<VersionDetail> => {
  return (
    await apiRequest<VersionDetail>(ENDPOINTS.assets.restore(assetUid, version), {
      method: 'POST',
      body: input,
      auth: true,
    })
  ).data;
};

/** Compares two versions (`current` allowed) as text (D-42). */
export const compareVersions = async (
  assetUid: string,
  from: string,
  to: string,
  signal?: AbortSignal
): Promise<VersionDiffEntry[]> => {
  return (
    await apiRequest<VersionDiffEntry[]>(ENDPOINTS.assets.compare(assetUid), {
      query: { from, to },
      auth: true,
      signal,
    })
  ).data;
};
