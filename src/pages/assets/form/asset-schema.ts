import { z } from 'zod';
import type { AssetInput } from '@/api/assets';

export const MIN_COPYRIGHT_YEAR = 1970;

/** Line breaks, control and format (e.g. bidirectional) characters: the holder is written into LICENSE files. */
const HIDDEN_CHARACTERS = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

/** Mirrors the backend AssetInput rules, including the publish gate (legal programme Phase 3). */
export const assetSchema = z
  .object({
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
    licenseCode: z.string(),
    copyrightHolder: z
      .string()
      .trim()
      .max(200, 'At most 200 characters.')
      .refine(
        (holder) => !HIDDEN_CHARACTERS.test(holder),
        'Use one line of plain text (no line breaks or control characters).'
      ),
    copyrightYear: z
      .string()
      .trim()
      .regex(/^(\d{4})?$/, 'Use a four-digit year.'),
  })
  .superRefine((values, ctx) => {
    // The browser's own year: the server accepts any year some time zone has reached (UTC+14).
    const year = Number(values.copyrightYear);
    if (values.copyrightYear && (year < MIN_COPYRIGHT_YEAR || year > new Date().getFullYear())) {
      ctx.addIssue({
        code: 'custom',
        path: ['copyrightYear'],
        message: `Use a year from ${MIN_COPYRIGHT_YEAR} to this year.`,
      });
    }
    if (values.visibility !== 'Public') return;
    if (!values.licenseCode)
      ctx.addIssue({
        code: 'custom',
        path: ['licenseCode'],
        message: 'A Public asset needs a licence (or All rights reserved).',
      });
    if (!values.copyrightHolder)
      ctx.addIssue({
        code: 'custom',
        path: ['copyrightHolder'],
        message: 'A Public asset needs a copyright holder.',
      });
    if (!values.copyrightYear)
      ctx.addIssue({
        code: 'custom',
        path: ['copyrightYear'],
        message: 'A Public asset needs a copyright year.',
      });
  });

export type AssetValues = z.infer<typeof assetSchema>;

/** The licence fields as the request body: empty values become null; nothing is assigned by default. */
export const toLicenseInput = (values: {
  licenseCode: string;
  copyrightHolder: string;
  copyrightYear: string;
}): {
  licenseCode: string | null;
  copyrightHolder: string | null;
  copyrightYear: number | null;
} => {
  const holder = values.copyrightHolder.trim();
  return {
    licenseCode: values.licenseCode || null,
    copyrightHolder: holder || null,
    copyrightYear: values.copyrightYear.trim() ? Number(values.copyrightYear) : null,
  };
};

/** Valid form values as the request body: empty selects become null. */
export const toAssetInput = (values: AssetValues): AssetInput => {
  return {
    name: values.name,
    summary: values.summary,
    typeCode: values.typeCode,
    visibility: values.visibility,
    categoryUid: values.categoryUid || null,
    technologyCode: values.technologyCode || null,
    ...toLicenseInput(values),
  };
};

/** Form values for an existing asset's licence (empty when none is confirmed yet). */
export const licenseDefaults = (asset?: {
  license: { code: string } | null;
  copyrightHolder: string | null;
  copyrightYear: number | null;
}) => {
  return {
    licenseCode: asset?.license?.code ?? '',
    copyrightHolder: asset?.copyrightHolder ?? '',
    copyrightYear: asset?.copyrightYear?.toString() ?? '',
  };
};
