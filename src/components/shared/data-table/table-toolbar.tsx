import { Download, LayoutGrid, Loader2, Plus, Rows3, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';
import { ColumnFilter } from './column-filter';
import type {
  ColumnDef,
  ExportFormat,
  TableFilters,
  TableSort,
  ViewMode,
} from './data-table.types';

const FORMAT_LABELS: Record<ExportFormat, string> = { csv: 'CSV', excel: 'Excel', pdf: 'PDF' };

type TableToolbarProps<T> = {
  search?: { term: string; onChange: (term: string) => void; placeholder: string; busy?: boolean };
  viewMode: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  exportFormats: ExportFormat[];
  exporting: boolean;
  exportScope: string;
  onExport: (format: ExportFormat) => void;
  /** Card view has no header: its sort and filters live in the toolbar. */
  columns: ColumnDef<T>[];
  sort: TableSort;
  onSortChange: (sort: TableSort) => void;
  filters: TableFilters;
  onFilterChange: (key: string, values: string[]) => void;
  onFilterOpen?: (key: string) => void;
  onAdd?: () => void;
  addButtonLabel?: string;
  extra?: ReactNode;
};

const ViewToggle = ({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) => {
  const item = (mode: ViewMode, label: string, icon: ReactNode) => (
    <button
      type="button"
      aria-pressed={value === mode}
      aria-label={label}
      title={label}
      onClick={() => onChange(mode)}
      className={cn(
        'focus-visible:ring-ring/50 inline-flex size-8 cursor-pointer items-center justify-center rounded-md outline-none focus-visible:ring-[3px] [&_svg]:size-4',
        value === mode ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
      )}
    >
      {icon}
    </button>
  );
  return (
    <div role="group" aria-label="View" className="bg-muted flex gap-0.5 rounded-lg p-0.5">
      {item('table', 'Table view', <Rows3 aria-hidden />)}
      {item('card', 'Card view', <LayoutGrid aria-hidden />)}
    </div>
  );
};

/** Search on the left; card-view sort and filters, Export, the view toggle and Add on the right. */
export const TableToolbar = <T,>(props: TableToolbarProps<T>) => {
  const { search, viewMode, onViewModeChange, exportFormats, exporting, columns } = props;
  const sortable = columns.filter((c) => c.sortable);
  const filterable = columns.filter((c) => c.filterable);
  const cardControls = viewMode === 'card';
  const sortValue = props.sort.field ? `${props.sort.field}:${props.sort.direction}` : '';

  return (
    // Phones: every control in the toolbar gets a 44px touch target (WCAG 2.5.5, design guideline §7).
    <div className="flex flex-wrap items-center gap-2 max-md:[&_button]:min-h-11 max-md:[&_button]:min-w-11 max-md:[&_input]:h-11 max-md:[&_select]:h-11">
      {search ? (
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search
            className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            type="search"
            aria-label={search.placeholder}
            placeholder={search.placeholder}
            className="pr-8 pl-8"
            value={search.term}
            onChange={(e) => search.onChange(e.target.value)}
          />
          {search.busy ? (
            <Loader2
              className="text-muted-foreground absolute top-1/2 right-2.5 size-4 -translate-y-1/2 animate-spin"
              aria-label="Searching"
            />
          ) : null}
        </div>
      ) : null}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {cardControls && sortable.length > 0 ? (
          <label className="text-muted-foreground flex items-center gap-2 text-sm">
            Sort
            <select
              className="border-input bg-background text-foreground focus-visible:ring-ring/50 h-8 cursor-pointer rounded-md border px-2 outline-none focus-visible:ring-[3px]"
              value={sortValue}
              onChange={(e) => {
                const [field, direction] = e.target.value.split(':');
                props.onSortChange(
                  field
                    ? { field, direction: direction as 'asc' | 'desc' }
                    : { field: undefined, direction: 'asc' }
                );
              }}
            >
              <option value="">Default order</option>
              {sortable.flatMap((c) => [
                <option key={`${c.key}:asc`} value={`${c.key}:asc`}>
                  {c.label} (A–Z, low–high)
                </option>,
                <option key={`${c.key}:desc`} value={`${c.key}:desc`}>
                  {c.label} (Z–A, high–low)
                </option>,
              ])}
            </select>
          </label>
        ) : null}
        {cardControls
          ? filterable.map((c) => (
              <ColumnFilter
                key={c.key}
                column={c}
                variant="toolbar"
                selected={props.filters[c.key] ?? []}
                onChange={(values) => props.onFilterChange(c.key, values)}
                onOpen={props.onFilterOpen}
              />
            ))
          : null}
        {exportFormats.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="sm" disabled={exporting}>
                {exporting ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <Download aria-hidden />
                )}
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>{props.exportScope}</DropdownMenuLabel>
              {exportFormats.map((format) => (
                <DropdownMenuItem key={format} onSelect={() => props.onExport(format)}>
                  {FORMAT_LABELS[format]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        {onViewModeChange ? <ViewToggle value={viewMode} onChange={onViewModeChange} /> : null}
        {props.extra}
        {props.onAdd ? (
          <Button type="button" size="sm" onClick={props.onAdd}>
            <Plus aria-hidden /> {props.addButtonLabel ?? 'Add'}
          </Button>
        ) : null}
      </div>
    </div>
  );
};
