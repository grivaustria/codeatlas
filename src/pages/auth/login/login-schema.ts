import { z } from 'zod';

/** Mirrors the backend LoginRequest rules (user name ≤ 64, password 12–128). */
export const loginSchema = z.object({
  userName: z.string().trim().min(1, 'Enter your user name.').max(64, 'At most 64 characters.'),
  password: z
    .string()
    .min(12, 'Passwords are at least 12 characters.')
    .max(128, 'At most 128 characters.'),
});

export type LoginValues = z.infer<typeof loginSchema>;
