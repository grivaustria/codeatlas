export const DETAIL_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'preview', label: 'Preview' },
  { id: 'configuration', label: 'Configuration' },
  { id: 'source', label: 'Source' },
  { id: 'docs', label: 'Documentation' },
  { id: 'examples', label: 'Examples' },
  { id: 'dependencies', label: 'Dependencies' },
  { id: 'tests', label: 'Tests' },
  { id: 'history', label: 'History' },
] as const;

export type DetailTab = (typeof DETAIL_TABS)[number]['id'];

export const isDetailTab = (value: unknown): value is DetailTab => {
  return DETAIL_TABS.some((t) => t.id === value);
};
