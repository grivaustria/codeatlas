import type { Asset } from '../assets/assets.types';

export type CountByCode = { code: string; name: string; count: number };

export type DashboardSummary = {
  totalAssets: number;
  byType: CountByCode[];
  byTechnology: CountByCode[];
  recentlyAdded: Asset[];
  recentlyModified: Asset[];
  /** The owner's favorites; always empty for visitors. */
  favorites: Asset[];
  /** Most viewed assets (D-12). */
  frequentlyAccessed: Asset[];
};
