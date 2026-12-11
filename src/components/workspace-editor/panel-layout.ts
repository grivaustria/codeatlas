import type { PanelLayout } from '@/api/workspaces';

// Panel ids and defaults for the editor layout (D-19). Sizes are percentages; 0 means collapsed.

export const COLUMN_IDS = ['explorer', 'editor', 'preview'] as const;
export const ROW_IDS = ['main', 'bottom'] as const;

export const DEFAULT_COLUMNS: PanelLayout = { explorer: 20, editor: 50, preview: 30 };
export const DEFAULT_ROWS: PanelLayout = { main: 75, bottom: 25 };

/**
 * A saved layout comes from the server as untrusted JSON: use it only when it names exactly these
 * panels with sizes that add up to 100%, else fall back to the defaults.
 */
export const restoreLayout = (
  saved: PanelLayout | undefined,
  ids: readonly string[],
  fallback: PanelLayout
): PanelLayout => {
  if (!saved) return fallback;
  const sizes = ids.map((id) => saved[id]);
  const valid = sizes.every(
    (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100
  );
  const total = sizes.reduce((sum, v) => sum + (v ?? 0), 0);
  return valid && Math.abs(total - 100) <= 1
    ? Object.fromEntries(ids.map((id, i) => [id, sizes[i]]))
    : fallback;
};

export const isCollapsed = (layout: PanelLayout | undefined, id: string): boolean => {
  return (layout?.[id] ?? 1) < 0.5;
};
