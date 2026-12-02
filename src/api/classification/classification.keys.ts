import type { ReferenceKind, ReferenceParams } from './classification.types';

export const classificationKeys = {
  all: ['classification'] as const,
  kind: (kind: ReferenceKind) => [...classificationKeys.all, kind] as const,
  list: (kind: ReferenceKind, params: ReferenceParams) =>
    [...classificationKeys.kind(kind), 'list', params] as const,
  licenses: () => [...classificationKeys.all, 'licenses'] as const,
};
