import type { ComponentProps } from 'react';
import type { FieldError } from 'react-hook-form';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type TextareaFieldProps = ComponentProps<typeof Textarea> & {
  id: string;
  label: string;
  error?: FieldError;
  hint?: string;
};

/** `FormField` for multi-line text: label, textarea, hint and error wired for screen readers. */
export const TextareaField = ({ id, label, error, hint, ...textarea }: TextareaFieldProps) => {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...textarea}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      ) : null}
      {error?.message ? (
        <p id={`${id}-error`} role="alert" className="text-destructive text-xs">
          {error.message}
        </p>
      ) : null}
    </div>
  );
};
