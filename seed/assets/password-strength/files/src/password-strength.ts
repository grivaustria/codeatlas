const LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'] as const;

export type PasswordStrength = { score: 0 | 1 | 2 | 3 | 4; label: string };

/** One point each for: 8+ characters, an upper-case letter, a digit, a symbol. Empty input → no label. */
export function getPasswordStrength(value: string): PasswordStrength {
  let score = 0;
  if (value.length >= 8) score++;
  if (/[A-Z]/.test(value)) score++;
  if (/[0-9]/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  return { score: score as PasswordStrength['score'], label: value ? LABELS[score] : '' };
}
