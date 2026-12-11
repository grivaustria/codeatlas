import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * Hands keyboard focus back to whatever had it before a dialog opened (WCAG 2.4.3). Radix returns focus only to a
 * `DialogTrigger`; our dialogs open from plain buttons, shortcuts and menus, so without this focus fell to the page.
 * Pass the result to `DialogContent`'s `onCloseAutoFocus`.
 */
export const useReturnFocus = (open: boolean) => {
  const opener = useRef<HTMLElement | null>(null);
  // A layout effect runs before the dialog's own effect moves focus inside it.
  useLayoutEffect(() => {
    if (open)
      opener.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, [open]);
  return useCallback((event: Event) => {
    const target = opener.current;
    opener.current = null;
    if (!target?.isConnected || target === document.body) return;
    event.preventDefault();
    target.focus();
  }, []);
};
