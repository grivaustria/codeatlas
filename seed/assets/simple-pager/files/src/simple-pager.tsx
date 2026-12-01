type SimplePagerProps = {
  page: number;
  totalPages: number;
  totalCount: number;
  onPage: (page: number) => void;
};

/** "42 total · page 2 of 3" with Previous / Next. Pages are 1-based. */
export function SimplePager({ page, totalPages, totalCount, onPage }: SimplePagerProps) {
  const pages = Math.max(totalPages, 1);
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
      <span>
        {totalCount} total · page {page} of {pages}
      </span>
      <div className="flex gap-1">
        <button type="button" className="inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <button type="button" className="inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </nav>
  );
}
