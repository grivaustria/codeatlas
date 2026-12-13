import { Filter, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/utils/cn';
import type { ColumnDef } from './data-table.types';
import { toOption } from './table-text';

type ColumnFilterProps<T> = {
  column: ColumnDef<T>;
  selected: string[];
  onChange: (values: string[]) => void;
  onOpen?: (columnKey: string) => void;
  /** `header`: a small icon button inside the column header; `toolbar`: a labelled button (card view). */
  variant?: 'header' | 'toolbar';
};

/** Checkbox filter for one column; the column's `renderFilter` replaces the list for big, searched sets. */
export const ColumnFilter = <T,>(props: ColumnFilterProps<T>) => {
  const { column, selected, onChange, onOpen, variant = 'header' } = props;
  const active = selected.length > 0;
  const options = (column.filterOptions ?? []).map(toOption);
  const toggle = (value: string, checked: boolean) =>
    onChange(checked ? [...selected, value] : selected.filter((v) => v !== value));

  return (
    <Popover onOpenChange={(open) => (open ? onOpen?.(column.key) : undefined)}>
      <PopoverTrigger asChild>
        {variant === 'header' ? (
          <button
            type="button"
            aria-label={`Filter ${column.label}${active ? ` (${selected.length} selected)` : ''}`}
            className={cn(
              'focus-visible:ring-ring/50 hover:bg-accent inline-flex size-6 cursor-pointer items-center justify-center rounded outline-none focus-visible:ring-[3px]',
              active ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            <Filter className={cn('size-3.5', active && 'fill-current')} aria-hidden />
          </button>
        ) : (
          <Button type="button" variant="outline" size="sm" aria-pressed={active}>
            <Filter className={cn(active && 'fill-current')} aria-hidden />
            {column.label}
            {active ? <span className="tabular-nums">({selected.length})</span> : null}
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        <p className="text-sm font-medium">Filter by {column.label.toLowerCase()}</p>
        {column.renderFilter ? (
          column.renderFilter(selected, onChange)
        ) : column.filterOptionsLoading ? (
          <p role="status" className="text-muted-foreground flex items-center gap-2 py-2 text-sm">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Loading options…
          </p>
        ) : options.length === 0 ? (
          <p className="text-muted-foreground py-2 text-sm">No options.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {options.map((option) => (
              <li key={option.value}>
                <label className="hover:bg-accent flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm">
                  <input
                    type="checkbox"
                    className="accent-primary size-4 cursor-pointer"
                    checked={selected.includes(option.value)}
                    onChange={(e) => toggle(option.value, e.target.checked)}
                  />
                  {option.label}
                </label>
              </li>
            ))}
          </ul>
        )}
        {active ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => onChange([])}
          >
            Clear filter
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
};
