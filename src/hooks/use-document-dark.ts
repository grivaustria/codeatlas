import { useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
};

const isDark = () => document.documentElement.classList.contains('dark');

/** Follows the `dark` class `useTheme` sets on <html>, for widgets that need a theme name (Monaco). */
export const useDocumentDark = (): boolean => {
  return useSyncExternalStore(subscribe, isDark, () => false);
};
