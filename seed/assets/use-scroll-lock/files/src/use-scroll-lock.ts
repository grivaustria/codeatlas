import { useEffect } from 'react';

/** While mounted (and `locked`), the page behind cannot scroll. Restores the previous value on unmount. */
export function useScrollLock(locked = true): void {
  useEffect(() => {
    if (!locked) return undefined;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [locked]);
}
