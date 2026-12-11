import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Joins class names and lets later Tailwind classes win over earlier conflicting ones. */
export const cn = (...inputs: ClassValue[]) => {
  return twMerge(clsx(inputs));
};
