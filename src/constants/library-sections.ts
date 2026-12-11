/** Sidebar library sections → asset type codes (the codes are seeded reference data on the API). */
export const LIBRARY_SECTIONS = [
  { section: 'components', typeCode: 'component', label: 'Components' },
  { section: 'utilities', typeCode: 'helper', label: 'Utilities' },
  { section: 'hooks', typeCode: 'hook', label: 'Custom Hooks' },
  { section: 'snippets', typeCode: 'snippet', label: 'Snippets' },
] as const;

export type LibrarySection = (typeof LIBRARY_SECTIONS)[number]['section'];

export const sectionByName = (section: string) => {
  return LIBRARY_SECTIONS.find((s) => s.section === section);
};

export const sectionByTypeCode = (typeCode: string) => {
  return LIBRARY_SECTIONS.find((s) => s.typeCode === typeCode);
};
