import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { PAGE_SIZE_OPTIONS } from '@/constants/search';

type PagerProps = {
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  /** With pageSize the range shows ("Showing 11–20 of 134"); with onPageSizeChange the Rows dropdown too. */
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  /** While a page loads: the pager stays in place but can't be used. */
  disabled?: boolean;
};

const clamp = (value: number, max: number) => Math.min(Math.max(value, 1), Math.max(max, 1));

/**
 * Range + jump box: "Showing 11–20 of 134 · Rows [10]" and |« ‹ Page [2] of 14 › »|. The page number can be
 * typed; Enter or leaving the box jumps, and out-of-range numbers are clamped.
 */
export const Pager = (props: PagerProps) => {
  const { page, totalPages, totalCount, onPageChange, pageSize, onPageSizeChange, disabled } =
    props;
  const pages = Math.max(totalPages, 1);
  const [draft, setDraft] = useState<string | null>(null);
  const inputId = useId();
  if (totalCount === 0) return null;

  const go = (target: number) => {
    setDraft(null);
    const next = clamp(target, pages);
    if (next !== page) onPageChange(next);
  };
  const commit = (event?: FormEvent) => {
    event?.preventDefault();
    if (draft === null) return;
    const typed = Number.parseInt(draft, 10);
    if (Number.isNaN(typed)) setDraft(null);
    else go(typed);
  };
  const first = pageSize ? (page - 1) * pageSize + 1 : 0;
  const last = pageSize ? Math.min(page * pageSize, totalCount) : 0;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm"
    >
      <div className="text-muted-foreground flex items-center gap-3">
        <span className="hidden sm:inline" aria-live="polite">
          {pageSize
            ? `Showing ${first}–${last} of ${totalCount}`
            : `${totalCount} ${totalCount === 1 ? 'item' : 'items'}`}
        </span>
        {onPageSizeChange && pageSize ? (
          <label className="flex items-center gap-2">
            Rows
            <select
              className="border-input bg-background focus-visible:ring-ring/50 h-8 cursor-pointer rounded-md border px-2 outline-none focus-visible:ring-[3px]"
              value={pageSize}
              disabled={disabled}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          className="size-8"
          aria-label="First page"
          disabled={disabled || page <= 1}
          onClick={() => go(1)}
        >
          <ChevronsLeft aria-hidden />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-8"
          aria-label="Previous page"
          disabled={disabled || page <= 1}
          onClick={() => go(page - 1)}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <form onSubmit={commit} className="flex items-center gap-1.5 px-1">
          <label htmlFor={inputId} className="text-muted-foreground">
            Page
          </label>
          <input
            id={inputId}
            inputMode="numeric"
            aria-label={`Page number, 1 to ${pages}`}
            className="border-input bg-background focus-visible:ring-ring/50 h-8 w-12 rounded-md border text-center tabular-nums outline-none focus-visible:ring-[3px]"
            value={draft ?? String(page)}
            disabled={disabled}
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
            onBlur={() => commit()}
            onFocus={(e) => e.target.select()}
          />
          <span className="text-muted-foreground whitespace-nowrap">of {pages}</span>
        </form>
        <Button
          variant="outline"
          size="icon"
          className="size-8"
          aria-label="Next page"
          disabled={disabled || page >= pages}
          onClick={() => go(page + 1)}
        >
          <ChevronRight aria-hidden />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-8"
          aria-label="Last page"
          disabled={disabled || page >= pages}
          onClick={() => go(pages)}
        >
          <ChevronsRight aria-hidden />
        </Button>
      </div>
    </nav>
  );
};
