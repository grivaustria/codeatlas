export const CONTENT_PARTS = ['files', 'docs', 'examples', 'dependencies', 'properties'] as const;

export type ContentPart = (typeof CONTENT_PARTS)[number];

export function isContentPart(value: unknown): value is ContentPart {
  return CONTENT_PARTS.some((p) => p === value);
}
