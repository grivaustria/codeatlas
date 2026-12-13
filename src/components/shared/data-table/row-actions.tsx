import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import type { ActionDef } from './data-table.types';

/** The row's actions as icon buttons (title as accessible name and tooltip); hidden ones are skipped. */
export const RowActions = <T,>({ row, actions }: { row: T; actions: ActionDef<T>[] }) => {
  const visible = actions.filter((a) => !a.show || a.show(row));
  if (visible.length === 0) return null;
  return (
    <div className="flex items-center justify-end gap-1">
      {visible.map((action) => {
        const iconOnly = (action.size ?? 'icon') === 'icon';
        return (
          <Button
            key={action.title}
            type="button"
            variant={action.variant ?? 'ghost'}
            size={iconOnly ? 'icon' : action.size}
            className={cn(iconOnly && 'size-8', action.className)}
            title={action.title}
            aria-label={iconOnly ? action.title : undefined}
            disabled={action.disabled?.(row)}
            onClick={(e) => {
              e.stopPropagation();
              action.onClick(row);
            }}
          >
            {action.icon}
            {iconOnly ? null : action.title}
          </Button>
        );
      })}
    </div>
  );
};
