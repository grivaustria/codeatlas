import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { EmptyState } from '@/components/shared/state-views';
import { cn } from '@/utils/cn';
import { RowActions } from './row-actions';
import { useTableContext } from './table-context';

type CardViewProps<T> = {
  rows: T[];
  renderCard: (row: T) => ReactNode;
  selectable: boolean;
  isLoading: boolean;
  isFetching: boolean;
  emptyMessage: string;
};

/** The card view: the same page of rows as the table, as a responsive grid of cards. */
export const CardView = <T,>(props: CardViewProps<T>) => {
  const { rows, renderCard, selectable, isLoading, isFetching, emptyMessage } = props;
  const { getRowId, selected, toggleRow, rowActions } = useTableContext<T>();

  if (isLoading || rows.length === 0)
    return (
      <div className="flex min-h-60 items-center justify-center rounded-lg border">
        {isLoading ? (
          <span role="status" className="text-muted-foreground flex items-center gap-2 text-sm">
            <Loader2 className="size-5 animate-spin" aria-hidden /> Loading…
          </span>
        ) : (
          <EmptyState title={emptyMessage} />
        )}
      </div>
    );

  return (
    <div className="relative" aria-busy={isFetching}>
      <ul
        className={cn(
          'grid gap-3 transition-opacity sm:grid-cols-2 xl:grid-cols-3',
          isFetching && 'opacity-60'
        )}
      >
        {rows.map((row) => {
          const id = getRowId(row);
          const isSelected = selected.has(id);
          return (
            <li
              key={id}
              className={cn(
                'bg-card text-card-foreground flex flex-col gap-3 rounded-lg border p-4',
                isSelected && 'ring-ring/60 ring-2'
              )}
            >
              <div className="flex min-w-0 items-start gap-3">
                {selectable ? (
                  <input
                    type="checkbox"
                    aria-label="Select"
                    className="accent-primary mt-1 size-4 shrink-0 cursor-pointer"
                    checked={isSelected}
                    onChange={() => toggleRow(row)}
                  />
                ) : null}
                <div className="min-w-0 flex-1">{renderCard(row)}</div>
              </div>
              {rowActions.length > 0 ? (
                <div className="mt-auto border-t pt-2">
                  <RowActions row={row} actions={rowActions} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {isFetching ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span
            role="status"
            className="text-muted-foreground bg-background/80 flex items-center gap-2 rounded-md px-3 py-2 text-sm"
          >
            <Loader2 className="size-5 animate-spin" aria-hidden /> Updating…
          </span>
        </div>
      ) : null}
    </div>
  );
};
