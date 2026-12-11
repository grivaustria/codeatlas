import { ENDPOINTS } from '@/constants/endpoints';
import type { Paged } from '../api-types';
import { apiPaged, apiRequest } from '../client';
import type {
  License,
  ReferenceEntity as EntityOf,
  ReferenceInput as InputOf,
  ReferenceKind,
  ReferenceParams,
} from './classification.types';

/** Licences (read-only reference data): the first 100, in display order. */
export const listLicenses = (signal?: AbortSignal): Promise<Paged<License>> => {
  return apiPaged<License>(ENDPOINTS.licenses.list, { query: { pageSize: 100 }, signal });
};

/** The three reference resources share one REST shape: list, get, create, update, archive, restore. */
export const listReference = <K extends ReferenceKind>(
  kind: K,
  params: ReferenceParams,
  signal?: AbortSignal
): Promise<Paged<EntityOf[K]>> => {
  return apiPaged<EntityOf[K]>(ENDPOINTS[kind].list, { query: params, auth: true, signal });
};

export const saveReference = async <K extends ReferenceKind>(
  kind: K,
  input: InputOf[K],
  uid?: string
): Promise<EntityOf[K]> => {
  const path = uid ? ENDPOINTS[kind].item(uid) : ENDPOINTS[kind].list;
  return (
    await apiRequest<EntityOf[K]>(path, { method: uid ? 'PUT' : 'POST', body: input, auth: true })
  ).data;
};

export const setReferenceActive = async <K extends ReferenceKind>(
  kind: K,
  uid: string,
  active: boolean
): Promise<EntityOf[K]> => {
  const path = `${ENDPOINTS[kind].item(uid)}/${active ? 'restore' : 'archive'}`;
  return (await apiRequest<EntityOf[K]>(path, { method: 'POST', auth: true })).data;
};
