import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import { useTheme } from '@/hooks/use-theme';

afterEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

describe('useTheme', () => {
  it('is dark when the visitor has no saved choice', () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.resolved).toBe('dark');
    expect(document.documentElement).toHaveClass('dark');
  });

  it('keeps a saved light choice', () => {
    localStorage.setItem(STORAGE_KEYS.theme, 'light');
    const { result } = renderHook(() => useTheme());
    expect(result.current.resolved).toBe('light');
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('saves the toggle so the next visit keeps it', () => {
    const { result } = renderHook(() => useTheme());
    act(() => result.current.toggle());
    expect(result.current.resolved).toBe('light');
    expect(localStorage.getItem(STORAGE_KEYS.theme)).toBe('light');
  });
});
