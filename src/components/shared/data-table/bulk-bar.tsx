import { X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { BulkActionDef } from './data-table.types';

type BulkBarProps<T> = {
  rows: T[];
  actions: BulkActionDef<T>[];
  onClear: () => void;
};

/** Shown while rows are selected: the count, Clear selection, and the bulk actions for those rows. */
export const BulkBar = <T,>({ rows, actions, onClear }: BulkBarProps<T>) => {
  const [running, setRunning] = useState<string | null>(null);
  if (rows.length === 0) return null;
  const run = async (action: BulkActionDef<T>) => {
    setRunning(action.label);
    try {
      await action.onClick(rows);
    } finally {
      setRunning(null);
    }
  };
  return (
    <div
      role="region"
      aria-label="Bulk actions"
      className="bg-muted flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm"
    >
      <span className="font-medium" aria-live="polite">
        {rows.length} selected
      </span>
      <Button type="button" variant="ghost" size="sm" onClick={onClear}>
        <X aria-hidden /> Clear selection
      </Button>
      <div className="ml-auto flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.label}
            type="button"
            size="sm"
            variant={action.variant ?? 'outline'}
            disabled={running !== null || action.disabled?.(rows)}
            onClick={() => void run(action)}
          >
            {action.icon}
            {running === action.label ? `${action.label}…` : action.label}
          </Button>
        ))}
      </div>
    </div>
  );
};
