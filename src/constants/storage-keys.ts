/**
 * The only browser-storage keys the app may use (CLAUDE.md §5): preferences and session plumbing,
 * never personal data. Prefix: the app slug, so apps on one origin don't collide.
 */
export const STORAGE_KEYS = {
  /** 'light' | 'dark' | 'system' (localStorage). Also read by the inline script in index.html. */
  theme: 'codeatlas.theme',
  /** Sidebar collapsed flag (localStorage). */
  sidebarCollapsed: 'codeatlas.sidebar-collapsed',
  /** Refresh token (sessionStorage): closing the tab ends the session. */
  refreshToken: 'codeatlas.refresh',
} as const;
