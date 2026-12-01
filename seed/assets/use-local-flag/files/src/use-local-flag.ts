import { useCallback, useState } from 'react';

/** Every key the app may write to browser storage lives here (never personal data). */
export const STORAGE_KEYS = {
  sidebarCollapsed: 'ui.sidebar.collapsed',
  welcomeDismissed: 'ui.welcome.dismissed',
} as const;

type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export function useLocalFlag(key: StorageKey, initial = false) {
  const [value, setValue] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initial : saved === 'true';
    } catch {
      return initial;
    }
  });

  const update = useCallback(
    (next: boolean) => {
      setValue(next);
      try {
        localStorage.setItem(key, String(next));
      } catch {
        // Storage blocked (private mode, policy): the value lasts for this page only.
      }
    },
    [key]
  );

  return [value, update] as const;
}
