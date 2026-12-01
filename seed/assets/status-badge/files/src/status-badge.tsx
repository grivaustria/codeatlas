type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const TONES: Record<Tone, string> = {
  neutral: 'bg-muted text-muted-foreground',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-destructive/15 text-destructive',
  info: 'bg-primary/15 text-primary',
};

export type StatusMap<S extends string> = Record<S, { label: string; tone: Tone }>;

/** One map per domain status; unknown values fall back to a neutral badge with the raw value. */
export function StatusBadge<S extends string>({ status, map }: { status: S | string; map: StatusMap<S> }) {
  const entry = (map as Record<string, { label: string; tone: Tone }>)[status] ?? { label: status, tone: 'neutral' as Tone };
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${TONES[entry.tone]}`}>{entry.label}</span>;
}

// Example map, kept next to the feature that owns the status.
export const ORDER_STATUS: StatusMap<'draft' | 'submitted' | 'approved' | 'rejected'> = {
  draft: { label: 'Draft', tone: 'neutral' },
  submitted: { label: 'Submitted', tone: 'info' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
};
