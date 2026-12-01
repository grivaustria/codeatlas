import { z } from 'zod';
import type { AssetInput } from '@/api/assets';

/** Mirrors the backend AssetInput rules. */
export const assetSchema = z.object({
  name: z.string().trim().min(1, 'Give the asset a name.').max(120, 'At most 120 characters.'),
  summary: z
    .string()
    .trim()
    .min(1, 'Describe it in one sentence.')
    .max(500, 'At most 500 characters.'),
  typeCode: z.string().min(1, 'Choose a type.'),
  categoryUid: z.string(),
  technologyCode: z.string(),
  visibility: z.enum(['Private', 'Public']),
});

export type AssetValues = z.infer<typeof assetSchema>;

/** Valid form values as the request body: empty selects become null. */
export function toAssetInput(values: AssetValues): AssetInput {
  return {
    ...values,
    categoryUid: values.categoryUid || null,
    technologyCode: values.technologyCode || null,
  };
}
