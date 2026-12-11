import { ENDPOINTS } from '@/constants/endpoints';
import { readRefreshToken, useAuthStore } from '@/stores/auth-store';
import { apiRequest, clearTokens, refreshSession, storeTokens } from '../client';
import type { CurrentUser, LoginInput, TokenPair } from './auth.types';

export const login = async (input: LoginInput): Promise<void> => {
  const { data } = await apiRequest<TokenPair>(ENDPOINTS.auth.login, {
    method: 'POST',
    body: input,
  });
  storeTokens(data);
};

export const logout = async (): Promise<void> => {
  const refreshToken = readRefreshToken();
  clearTokens();
  if (!refreshToken) return;
  try {
    await apiRequest<boolean>(ENDPOINTS.auth.logout, { method: 'POST', body: { refreshToken } });
  } catch {
    // Signed out locally either way; the token expires on its own.
  }
};

export const getCurrentUser = async (signal?: AbortSignal): Promise<CurrentUser> => {
  return (await apiRequest<CurrentUser>(ENDPOINTS.auth.me, { auth: true, signal })).data;
};

/** True when a usable session exists, renewing it from the refresh token if needed (route guards). */
export const ensureSession = async (): Promise<boolean> => {
  if (useAuthStore.getState().accessToken) return true;
  return (await refreshSession()) !== null;
};
