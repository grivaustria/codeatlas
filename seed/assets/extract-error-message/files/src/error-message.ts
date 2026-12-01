import { isValidElement, type ReactNode } from 'react';

export type ErrorDetails = { message: string; hint?: string };

/** Plain text from a React node (strings, numbers, arrays, elements' children). */
export function textOf(content: unknown): string {
  if (typeof content === 'string' || typeof content === 'number') return String(content);
  if (typeof content === 'function' || content === null || content === undefined) return '';
  if (Array.isArray(content)) return content.map(textOf).filter(Boolean).join(' ').trim();
  if (isValidElement<{ children?: ReactNode }>(content)) return textOf(content.props.children);
  return '';
}

/** A JSON error body that arrived as a Blob (e.g. a failed file download). */
export async function errorFromBlob(error: unknown): Promise<Partial<ErrorDetails> | null> {
  const blob = typeof error === 'object' && error !== null && 'error' in error && error.error instanceof Blob ? error.error : null;
  if (!blob) return null;
  try {
    return JSON.parse(await blob.text()) as Partial<ErrorDetails>;
  } catch {
    return null;
  }
}

/** The best message available, else `fallback`. Never throws. */
export function errorDetails(error: unknown, fallback = 'Something went wrong'): ErrorDetails {
  if (error instanceof Error) return { message: error.message || fallback };
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
    const hint = 'hint' in error && typeof error.hint === 'string' ? error.hint : undefined;
    return { message: error.message, hint };
  }
  return { message: fallback };
}
