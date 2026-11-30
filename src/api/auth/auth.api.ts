import { ENDPOINTS } from '@/constants/endpoints';
import { readRefreshToken, useAuthStore } from '@/stores/auth-store';
import { apiRequest, clearTokens, refreshSession, storeTokens } from '../client';
import type { CurrentUser, LoginInput, TokenPair } from './auth.types';

export async function login(input: LoginInput): Promise<void> {
  const { data } = await apiRequest<TokenPair>(ENDPOINTS.auth.login, {
    method: 'POST',
    body: input,
  });
  storeTokens(data);
}

export async function logout(): Promise<void> {
  const refreshToken = readRefreshToken();
  clearTokens();
  if (!refreshToken) return;
  try {
    await apiRequest<boolean>(ENDPOINTS.auth.logout, { method: 'POST', body: { refreshToken } });
  } catch {
    // Signed out locally either way; the token expires on its own.
  }
}

export async function getCurrentUser(signal?: AbortSignal): Promise<CurrentUser> {
  return (await apiRequest<CurrentUser>(ENDPOINTS.auth.me, { auth: true, signal })).data;
}

/** True when a usable session exists, renewing it from the refresh token if needed (route guards). */
export async function ensureSession(): Promise<boolean> {
  if (useAuthStore.getState().accessToken) return true;
  return (await refreshSession()) !== null;
}
