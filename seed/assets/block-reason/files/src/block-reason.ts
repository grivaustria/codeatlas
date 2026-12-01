export type BlockRule<C> = { when: (context: C) => boolean; reason: string };

/** The first matching rule's reason, or null when the action is allowed. */
export function blockReason<C>(context: C, rules: readonly BlockRule<C>[]): string | null {
  return rules.find((rule) => rule.when(context))?.reason ?? null;
}

// Example: rules for "Submit order", kept next to the screen.
type OrderContext = { canSubmit: boolean; lineCount: number; status: string; dirty: boolean };

export const SUBMIT_RULES: BlockRule<OrderContext>[] = [
  { when: (c) => !c.canSubmit, reason: 'You do not have permission to submit orders.' },
  { when: (c) => c.status !== 'draft', reason: 'Only draft orders can be submitted.' },
  { when: (c) => c.lineCount === 0, reason: 'Add at least one line first.' },
  { when: (c) => c.dirty, reason: 'Save your changes first.' },
];
