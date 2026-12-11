/** Documentation sections in display order; mirrors the backend `DocSection.All` (FR-DOC-01, D-14). */
export const DOC_SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'purpose', label: 'Purpose' },
  { id: 'installation', label: 'Installation' },
  { id: 'dependencies', label: 'Dependencies' },
  { id: 'configuration', label: 'Configuration' },
  { id: 'usage', label: 'Usage' },
  { id: 'api', label: 'API (parameters, return type, types)' },
  { id: 'examples', label: 'Examples' },
  { id: 'edgeCases', label: 'Edge cases' },
  { id: 'limitations', label: 'Limitations' },
  { id: 'changelog', label: 'Changelog' },
] as const;

export type DocSectionId = (typeof DOC_SECTIONS)[number]['id'];

export const docSectionLabel = (id: string): string => {
  return DOC_SECTIONS.find((s) => s.id === id)?.label ?? id;
};

/** Test files are shown on their own tab (D-14); they run from Phase 4. */
export const isTestFile = (path: string): boolean => {
  return /\.(test|spec)\.[a-z0-9]+$/i.test(path);
};
