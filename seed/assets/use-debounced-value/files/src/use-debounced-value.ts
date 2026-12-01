import { useEffect, useState } from 'react';

/** Shared, never per page. */
export const SEARCH_DEBOUNCE_MS = 400;

/** The value, updated only after it has stopped changing for `delay` ms (search boxes). */
export function useDebouncedValue<T>(value: T, delay: number = SEARCH_DEBOUNCE_MS): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
