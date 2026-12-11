import { request, type APIRequestContext } from '@playwright/test';
import { API_URL, OWNER } from './credentials';

export type SeededAsset = { uid: string; slug: string; name: string };
type Envelope<T> = { data: T };

/** An API client signed in as the owner, for setting up data a journey starts from (real backend, no mocks). */
export const ownerApi = async (): Promise<APIRequestContext> => {
  const anonymous = await request.newContext({ baseURL: API_URL });
  const login = await anonymous.post('/api/auth/login', { data: OWNER });
  if (!login.ok()) throw new Error(`Owner sign-in failed: ${login.status()}`);
  const { data } = (await login.json()) as Envelope<{ accessToken: string }>;
  await anonymous.dispose();
  return request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: { Authorization: `Bearer ${data.accessToken}` },
  });
};

/** A Private React component with the given files as its version 1.1.0. */
export const seedComponent = async (
  api: APIRequestContext,
  name: string,
  files: { path: string; content: string }[]
): Promise<SeededAsset> => {
  const created = await api.post('/api/assets', {
    data: {
      name,
      summary: `${name}: fictional E2E asset.`,
      typeCode: 'component',
      technologyCode: 'react',
      visibility: 'Private',
    },
  });
  if (!created.ok()) throw new Error(`Creating ${name} failed: ${created.status()}`);
  const asset = ((await created.json()) as Envelope<SeededAsset>).data;
  const version = await api.post(`/api/assets/${asset.uid}/versions`, {
    data: { bump: 'minor', baseVersion: '1.0.0', changeDescription: 'E2E starting files', files },
  });
  if (!version.ok()) throw new Error(`Saving files for ${name} failed: ${version.status()}`);
  return asset;
};

/** A scratch workspace (never an asset) holding these files; returns its uid. */
export const seedScratch = async (
  api: APIRequestContext,
  name: string,
  template: 'react-ts' | 'vanilla-ts' | 'static' | null,
  files: { path: string; content: string }[]
): Promise<string> => {
  const created = await api.post('/api/workspaces', { data: { name, template, files } });
  if (!created.ok()) throw new Error(`Creating scratch ${name} failed: ${created.status()}`);
  return ((await created.json()) as Envelope<{ uid: string }>).data.uid;
};
