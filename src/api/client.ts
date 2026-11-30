import type { ApiEnvelope, ApiMeta, Paged } from './api-types';
import { ENDPOINTS } from '@/constants/endpoints';
import { readRefreshToken, useAuthStore, writeRefreshToken } from '@/stores/auth-store';

/** Backend origin, e.g. `https://api.example.com`. Empty: same origin (the Vite dev proxy forwards /api). */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly type: string;

  constructor(status: number, type: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.type = type;
  }
}

export type ApiResult<T> = { data: T; meta: ApiMeta };

export type QueryValue = string | number | boolean | null | undefined;

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Sends the bearer token and refreshes it once on a 401. */
  auth?: boolean;
  signal?: AbortSignal;
};

export type TokenPair = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

function buildUrl(path: string, query: RequestOptions['query']): string {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.set(key, String(value));
  });
  return url.toString();
}

async function send<T>(
  path: string,
  options: RequestOptions,
  token: string | null
): Promise<{ response: Response; envelope: ApiEnvelope<T> | null }> {
  const isForm = options.body instanceof FormData;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const body =
    options.body === undefined
      ? undefined
      : isForm
        ? (options.body as FormData)
        : JSON.stringify(options.body);
  const response = await fetch(buildUrl(path, options.query), {
    method: options.method ?? 'GET',
    headers,
    body,
    signal: options.signal,
  });
  const text = await response.text();
  let envelope: ApiEnvelope<T> | null = null;
  try {
    envelope = text ? (JSON.parse(text) as ApiEnvelope<T>) : null;
  } catch {
    envelope = null;
  }
  return { response, envelope };
}

export function storeTokens(tokens: TokenPair) {
  writeRefreshToken(tokens.refreshToken);
  useAuthStore.getState().setAccessToken(tokens.accessToken);
}

export function clearTokens() {
  writeRefreshToken(null);
  useAuthStore.getState().setAccessToken(null);
}

let refreshing: Promise<string | null> | null = null;

/** Exchanges the stored refresh token for a new pair. Concurrent callers share one request. */
export function refreshSession(): Promise<string | null> {
  if (refreshing) return refreshing;
  const refreshToken = readRefreshToken();
  if (!refreshToken) return Promise.resolve(null);

  refreshing = send<TokenPair>(
    ENDPOINTS.auth.refresh,
    { method: 'POST', body: { refreshToken } },
    null
  )
    .then(({ response, envelope }) => {
      if (!response.ok || !envelope) {
        clearTokens();
        return null;
      }
      storeTokens(envelope.data);
      return envelope.data.accessToken;
    })
    .catch(() => null)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/** The one way to call the backend: unwraps the envelope or throws ApiError (rule A9). */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResult<T>> {
  let token = options.auth ? useAuthStore.getState().accessToken : null;
  let { response, envelope } = await send<T>(path, options, token);

  if (options.auth && response.status === 401) {
    token = await refreshSession();
    if (token) ({ response, envelope } = await send<T>(path, options, token));
  }

  if (!response.ok || !envelope) {
    throw new ApiError(
      response.status,
      envelope?.error.type ?? 'SYSTEM_ERROR',
      envelope?.error.message ?? `Request failed (${response.status}).`
    );
  }
  return { data: envelope.data, meta: envelope.meta };
}

/** A paged list call: `data` is the page's items, `meta` carries the totals. */
export async function apiPaged<T>(path: string, options: RequestOptions = {}): Promise<Paged<T>> {
  const { data, meta } = await apiRequest<T[]>(path, options);
  return {
    items: data,
    page: meta.page ?? 1,
    pageSize: meta.pageSize ?? data.length,
    totalCount: meta.totalCount ?? data.length,
    totalPages: meta.totalPages ?? 1,
  };
}
