// Responsive preview viewports (FR-RUN-05, D-34): only the frame width changes.

export type ViewportId = 'full' | 'desktop' | 'laptop' | 'tablet' | 'mobile';

export const VIEWPORTS: { id: ViewportId; label: string; width: number | null }[] = [
  { id: 'full', label: 'Full', width: null },
  { id: 'desktop', label: 'Desktop', width: 1280 },
  { id: 'laptop', label: 'Laptop', width: 1024 },
  { id: 'tablet', label: 'Tablet', width: 768 },
  { id: 'mobile', label: 'Mobile', width: 375 },
];

export const viewportWidth = (id: ViewportId): number | null => {
  return VIEWPORTS.find((v) => v.id === id)?.width ?? null;
};
