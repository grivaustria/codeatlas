import { useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '@/constants/storage-keys';

export type ThemePreference = 'light' | 'dark' | 'system';

/** With no saved choice the app is dark (the landing page design); index.html applies the same rule. */
const DEFAULT_PREFERENCE: ThemePreference = 'dark';

const readPreference = (): ThemePreference => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : DEFAULT_PREFERENCE;
  } catch {
    return DEFAULT_PREFERENCE;
  }
};

const systemPrefersDark = (): boolean => {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
};

/** Light/dark via the `dark` class on <html>; components only use theme tokens (never `dark:`). */
export const useTheme = () => {
  const [preference, setPreference] = useState<ThemePreference>(readPreference);
  const resolved: 'light' | 'dark' =
    preference === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : preference;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolved === 'dark');
  }, [resolved]);

  const setTheme = useCallback((next: ThemePreference) => {
    setPreference(next);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch {
      // Storage blocked: the choice lasts for this page only.
    }
  }, []);

  const toggle = useCallback(
    () => setTheme(resolved === 'dark' ? 'light' : 'dark'),
    [resolved, setTheme]
  );

  return { preference, resolved, setTheme, toggle };
};
