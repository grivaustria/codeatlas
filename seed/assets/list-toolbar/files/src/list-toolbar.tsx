import { Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';

type ListToolbarProps = {
  searchLabel: string;
  search: string;
  onSearchChange: (search: string) => void;
  showArchived: boolean;
  onShowArchivedChange: (show: boolean) => void;
  /** Omit to hide the button (e.g. no permission). */
  onAdd?: () => void;
  addLabel?: string;
  minSearchLength?: number;
};

export function ListToolbar({ searchLabel, search, onSearchChange, showArchived, onShowArchivedChange, onAdd, addLabel = 'Add', minSearchLength = 2 }: ListToolbarProps) {
  const [term, setTerm] = useState(search);
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = term.trim().length >= minSearchLength ? term.trim() : '';
      if (next !== search) onSearchChange(next);
    }, 300);
    return () => clearTimeout(timer);
  }, [term, search, onSearchChange, minSearchLength]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-56 flex-1">
        <Search aria-hidden className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <input type="search" aria-label={searchLabel} placeholder={`${searchLabel}…`} value={term} onChange={(e) => setTerm(e.target.value)} className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/30 aria-invalid:border-destructive pl-8" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={showArchived} onChange={(e) => onShowArchivedChange(e.target.checked)} />
        Show archived
      </label>
      {onAdd ? <button type="button" className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50" onClick={onAdd}><Plus aria-hidden className="size-4" /> {addLabel}</button> : null}
    </div>
  );
}
