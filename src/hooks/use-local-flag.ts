import { useCallback, useState } from 'react';
import { STORAGE_KEYS } from '@/constants/storage-keys';

type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/** A boolean UI preference remembered in localStorage under an allow-listed key. */
export const useLocalFlag = (key: StorageKey, initial = false) => {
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
        // Storage blocked: the value lasts for this page only.
      }
    },
    [key]
  );

  return [value, update] as const;
};
