import { z } from 'zod';
import type { ImportCandidate, ImportChoice } from '@/api/import-export';
import { assetSchema, licenseDefaults, toLicenseInput } from '@/pages/assets/form/asset-schema';

const itemSchema = z.object({
  include: z.boolean(),
  name: z.string(),
  summary: z.string(),
  typeCode: z.string(),
  categoryUid: z.string(),
  technologyCode: z.string(),
  visibility: z.enum(['Private', 'Public']),
  licenseCode: z.string(),
  copyrightHolder: z.string(),
  copyrightYear: z.string(),
});

/** Every included candidate must pass the asset rules (mirrors the backend ImportChoice / AssetInput). */
export const importSchema = z.object({ items: z.array(itemSchema) }).superRefine((value, ctx) => {
  value.items.forEach((item, i) => {
    if (!item.include) return;
    const result = assetSchema.safeParse(item);
    if (result.success) return;
    result.error.issues.forEach((issue) =>
      ctx.addIssue({ code: 'custom', message: issue.message, path: ['items', i, ...issue.path] })
    );
  });
});

export type ImportValues = z.infer<typeof importSchema>;

/** The preview's suggestions as form values; candidates with errors start (and stay) excluded. */
export const toImportValues = (candidates: ImportCandidate[]): ImportValues => {
  return {
    items: candidates.map((c) => ({
      include: c.errors.length === 0,
      name: c.name,
      summary: c.summary,
      typeCode: c.typeCode,
      categoryUid: c.categoryUid ?? '',
      technologyCode: c.technologyCode ?? '',
      visibility: c.visibility,
      // An archive never decides the licence: the owner chooses it here (legal programme Phase 3).
      ...licenseDefaults(),
    })),
  };
};

/** The included rows as the confirm body; each keeps its candidate's index and fingerprint (D-43). */
export const toImportChoices = (
  candidates: ImportCandidate[],
  values: ImportValues
): ImportChoice[] => {
  return values.items.flatMap((item, i) =>
    item.include
      ? [
          {
            index: candidates[i].index,
            fingerprint: candidates[i].fingerprint,
            name: item.name.trim(),
            summary: item.summary.trim(),
            typeCode: item.typeCode,
            technologyCode: item.technologyCode || null,
            categoryUid: item.categoryUid || null,
            visibility: item.visibility,
            ...toLicenseInput(item),
          },
        ]
      : []
  );
};
