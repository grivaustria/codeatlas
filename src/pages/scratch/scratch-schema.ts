import { z } from 'zod';

/** Mirrors the backend ScratchCreateInput / WorkspaceNameInput rules. */
export const scratchSchema = z.object({
  name: z.string().trim().min(1, 'Give it a name.').max(120, 'At most 120 characters.'),
  template: z.enum(['react-ts', 'vanilla-ts', 'static']),
});

export type ScratchValues = z.infer<typeof scratchSchema>;
