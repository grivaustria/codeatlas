/** Every backend path lives here (rule A3): API modules never hard-code '/api/...'. */
export const ENDPOINTS = {
  auth: {
    login: '/api/auth/login',
    refresh: '/api/auth/refresh',
    logout: '/api/auth/logout',
    me: '/api/auth/me',
  },
  health: '/api/health',
  assetTypes: {
    list: '/api/assetTypes',
    item: (uid: string) => `/api/assetTypes/${uid}`,
  },
  technologies: {
    list: '/api/technologies',
    item: (uid: string) => `/api/technologies/${uid}`,
  },
  categories: {
    list: '/api/categories',
    item: (uid: string) => `/api/categories/${uid}`,
  },
  assets: {
    list: '/api/assets',
    item: (slugOrUid: string) => `/api/assets/${encodeURIComponent(slugOrUid)}`,
  },
  dashboard: { summary: '/api/dashboard/summary' },
} as const;
