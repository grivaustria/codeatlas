/** Every backend path lives here (rule A3): API modules never hard-code '/api/...'. */
export const ENDPOINTS = {
  auth: {
    login: '/api/auth/login',
    refresh: '/api/auth/refresh',
    logout: '/api/auth/logout',
    me: '/api/auth/me',
  },
  health: '/api/health',
} as const;
