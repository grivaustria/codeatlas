import { z } from 'zod';

/** Mirrors the backend TagInput rules. */
export const tagSchema = z.object({
  name: z.string().trim().min(1, 'Give the tag a name.').max(50, 'At most 50 characters.'),
});

export type TagValues = z.infer<typeof tagSchema>;
