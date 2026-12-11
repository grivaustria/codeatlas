/** Files are edited in the editor workspace only (D-39). */
export const CONTENT_PARTS = ['docs', 'examples', 'dependencies', 'properties'] as const;

export type ContentPart = (typeof CONTENT_PARTS)[number];

export const isContentPart = (value: unknown): value is ContentPart => {
  return CONTENT_PARTS.some((p) => p === value);
};
