import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

type RangePaginationProps = {
  page: number;
  pageSize: number;
  totalCount: number;
  pageSizes?: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
};

export function RangePagination({ page, pageSize, totalCount, pageSizes = [10, 20, 50, 100], onPageChange, onPageSizeChange }: RangePaginationProps) {
  const pages = Math.max(1, Math.ceil(totalCount / pageSize));
  const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);
  const nav = (label: string, target: number, disabled: boolean, icon: ReactNode) => (
    <button type="button" aria-label={label} className="inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:opacity-50 px-2" disabled={disabled} onClick={() => onPageChange(target)}>{icon}</button>
  );
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p aria-live="polite">{from}–{to} of {totalCount}</p>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-muted-foreground">
          Rows
          <select className="rounded-md border bg-background px-2 py-1" value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))}>
            {pageSizes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        {nav('First page', 1, page <= 1, <ChevronFirst aria-hidden className="size-4" />)}
        {nav('Previous page', page - 1, page <= 1, <ChevronLeft aria-hidden className="size-4" />)}
        <span className="tabular-nums">{page} / {pages}</span>
        {nav('Next page', page + 1, page >= pages, <ChevronRight aria-hidden className="size-4" />)}
        {nav('Last page', pages, page >= pages, <ChevronLast aria-hidden className="size-4" />)}
      </div>
    </nav>
  );
}
