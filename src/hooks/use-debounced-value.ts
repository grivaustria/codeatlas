import { useEffect, useState } from 'react';
import { SEARCH_DEBOUNCE_MS } from '@/constants/search';

/** The value, updated only after it has stopped changing for `delay` ms (search boxes). */
export const useDebouncedValue = <T>(value: T, delay: number = SEARCH_DEBOUNCE_MS): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};
