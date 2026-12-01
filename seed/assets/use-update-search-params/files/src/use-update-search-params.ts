import { useCallback, useSyncExternalStore } from 'react';

type Patch = Record<string, string | number | boolean | null | undefined>;

function subscribe(callback: () => void) {
  window.addEventListener('popstate', callback);
  return () => window.removeEventListener('popstate', callback);
}

/** Router-agnostic: reads location.search and writes with history.replaceState (or pushState). */
export function useUpdateSearchParams() {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => '');
  const params = new URLSearchParams(search);

  const update = useCallback((patch: Patch, { push = false } = {}) => {
    const next = new URLSearchParams(window.location.search);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '' || value === false) next.delete(key);
      else next.set(key, String(value));
    });
    const query = next.toString();
    const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    window.history[push ? 'pushState' : 'replaceState'](null, '', url);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, []);

  return [params, update] as const;
}
