import { useCallback, useSyncExternalStore } from 'react';

/** Tailwind's `md` breakpoint: below it the app uses its phone layout. */
export const PHONE_QUERY = '(max-width: 767.98px)';

// Environments without matchMedia (jsdom, very old browsers) get the wide layout.
const supported = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/** True while the CSS media query matches; follows resizes and rotation. */
export const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!supported()) return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => supported() && window.matchMedia(query).matches,
    () => false
  );
};

/** True on phone-width screens (below Tailwind's `md`). */
export const useIsPhone = (): boolean => useMediaQuery(PHONE_QUERY);
