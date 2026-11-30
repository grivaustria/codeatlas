import type { Asset } from '../assets/assets.types';

export type CountByCode = { code: string; name: string; count: number };

export type DashboardSummary = {
  totalAssets: number;
  byType: CountByCode[];
  byTechnology: CountByCode[];
  recentlyAdded: Asset[];
  recentlyModified: Asset[];
};
