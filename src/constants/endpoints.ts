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
  licenses: { list: '/api/licenses' },
  categories: {
    list: '/api/categories',
    item: (uid: string) => `/api/categories/${uid}`,
  },
  tags: {
    list: '/api/tags',
    item: (uid: string) => `/api/tags/${uid}`,
  },
  assets: {
    list: '/api/assets',
    item: (slugOrUid: string) => `/api/assets/${encodeURIComponent(slugOrUid)}`,
    tags: (uid: string) => `/api/assets/${uid}/tags`,
    favorite: (uid: string) => `/api/assets/${uid}/favorite`,
    view: (uid: string) => `/api/assets/${uid}/view`,
    versions: (uid: string) => `/api/assets/${uid}/versions`,
    version: (uid: string, version: string) =>
      `/api/assets/${uid}/versions/${encodeURIComponent(version)}`,
    workspace: (uid: string) => `/api/assets/${uid}/workspace`,
    restore: (uid: string, version: string) => `/api/assets/${uid}/versions/${version}/restore`,
    compare: (uid: string) => `/api/assets/${uid}/versions/compare`,
    export: (uid: string, version: string) =>
      `/api/assets/${uid}/versions/${encodeURIComponent(version)}/export`,
    npmPackage: (uid: string, version: string) =>
      `/api/assets/${uid}/versions/${encodeURIComponent(version)}/npm-package`,
  },
  workspaces: {
    list: '/api/workspaces',
    item: (uid: string) => `/api/workspaces/${uid}`,
    name: (uid: string) => `/api/workspaces/${uid}/name`,
    archive: (uid: string) => `/api/workspaces/${uid}/archive`,
    restore: (uid: string) => `/api/workspaces/${uid}/restore`,
    promote: (uid: string) => `/api/workspaces/${uid}/promote`,
    versions: (uid: string) => `/api/workspaces/${uid}/versions`,
    files: (uid: string) => `/api/workspaces/${uid}/files`,
    session: (uid: string) => `/api/workspaces/${uid}/session`,
    reset: (uid: string) => `/api/workspaces/${uid}/reset`,
    template: (uid: string) => `/api/workspaces/${uid}/template`,
    export: (uid: string) => `/api/workspaces/${uid}/export`,
    runs: (uid: string) => `/api/workspaces/${uid}/runs`,
  },
  previewDependencies: {
    list: '/api/preview-dependencies',
    item: (uid: string) => `/api/preview-dependencies/${uid}`,
  },
  imports: { preview: '/api/imports/preview', confirm: '/api/imports' },
  exports: { assets: '/api/exports/assets' },
  runs: {
    availability: '/api/runs/availability',
    item: (uid: string) => `/api/runs/${uid}`,
    cancel: (uid: string) => `/api/runs/${uid}/cancel`,
  },
  search: '/api/search',
  dashboard: { summary: '/api/dashboard/summary' },
} as const;
