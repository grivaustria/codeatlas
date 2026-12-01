import { z } from 'zod';

/** Keep the schema next to the page and mirror the server's validation rules. */
export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(80, 'At most 80 characters.'),
  email: z.string().trim().email('Enter an email address.'),
});

export type ContactValues = z.infer<typeof contactSchema>;
