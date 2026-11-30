import type { ComponentProps } from 'react';
import { cn } from '@/utils/cn';

/** A styled native <select>: accessible and keyboard-friendly by default. */
export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        'border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive h-9 w-full rounded-md border px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
}
