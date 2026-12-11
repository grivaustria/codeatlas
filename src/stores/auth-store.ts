import { create } from 'zustand';
import { STORAGE_KEYS } from '@/constants/storage-keys';

/**
 * The access token never leaves memory. The refresh token is kept in sessionStorage: a reload keeps
 * the session, closing the tab ends it.
 */
type AuthState = {
  accessToken: string | null;
  setAccessToken: (token: string | null) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  setAccessToken: (accessToken) => set({ accessToken }),
}));

export const readRefreshToken = (): string | null => {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.refreshToken);
  } catch {
    return null;
  }
};

export const writeRefreshToken = (token: string | null) => {
  try {
    if (token) sessionStorage.setItem(STORAGE_KEYS.refreshToken, token);
    else sessionStorage.removeItem(STORAGE_KEYS.refreshToken);
  } catch {
    // Storage blocked (private mode): the session then lasts until the page reloads.
  }
};

export const useIsSignedIn = (): boolean => {
  return useAuthStore((s) => s.accessToken !== null);
};
