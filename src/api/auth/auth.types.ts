import type { TokenPair } from '../client';

export type { TokenPair };

export type LoginInput = { userName: string; password: string };

export type CurrentUser = {
  uid: string;
  userName: string;
  email: string;
  lastLoginAt: string | null;
};
