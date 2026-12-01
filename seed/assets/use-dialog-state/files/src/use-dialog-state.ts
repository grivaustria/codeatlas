import { useCallback, useState } from 'react';

/** `data` is the record being edited; undefined while creating or closed. */
export function useDialogState<T>() {
  const [state, setState] = useState<{ open: boolean; data?: T }>({ open: false });
  const openCreate = useCallback(() => setState({ open: true }), []);
  const openWith = useCallback((data: T) => setState({ open: true, data }), []);
  const close = useCallback(() => setState({ open: false }), []);
  return {
    open: state.open,
    data: state.data,
    mode: state.data === undefined ? ('create' as const) : ('edit' as const),
    openCreate,
    openWith,
    close,
    /** For dialog libraries that call onOpenChange(false). */
    onOpenChange: (open: boolean) => (open ? undefined : close()),
  };
}
