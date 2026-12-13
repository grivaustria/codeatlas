import { Ban, Eye, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import type { ActionDef } from './data-table.types';

type StandardActionHandlers<T> = {
  onView?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  onDeactivate?: (row: T) => void;
  onActivate?: (row: T) => void;
  /** Row status for Edit / Deactivate / Activate (default: always active). */
  isActive?: (row: T) => boolean;
};

/**
 * The common Actions column in the standard order: View, Edit, Delete, Deactivate (active rows), Activate
 * (inactive rows). Pass only the handlers the screen supports.
 */
export const standardRowActions = <T,>(handlers: StandardActionHandlers<T>): ActionDef<T>[] => {
  const active = handlers.isActive ?? (() => true);
  const actions: (ActionDef<T> | null)[] = [
    handlers.onView ? { title: 'View', icon: <Eye aria-hidden />, onClick: handlers.onView } : null,
    handlers.onEdit
      ? {
          title: 'Edit',
          icon: <Pencil aria-hidden />,
          onClick: handlers.onEdit,
          disabled: (row: T) => !active(row),
        }
      : null,
    handlers.onDelete
      ? {
          title: 'Delete',
          icon: <Trash2 aria-hidden />,
          onClick: handlers.onDelete,
          className: 'text-destructive hover:text-destructive',
        }
      : null,
    handlers.onDeactivate
      ? {
          title: 'Deactivate',
          icon: <Ban aria-hidden />,
          onClick: handlers.onDeactivate,
          className: 'text-destructive hover:text-destructive',
          show: (row: T) => active(row),
        }
      : null,
    handlers.onActivate
      ? {
          title: 'Activate',
          icon: <RotateCcw aria-hidden />,
          onClick: handlers.onActivate,
          show: (row: T) => !active(row),
        }
      : null,
  ];
  return actions.filter((a): a is ActionDef<T> => a !== null);
};
