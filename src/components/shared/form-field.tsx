import type { ComponentProps } from 'react';
import type { FieldError } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type FormFieldProps = ComponentProps<typeof Input> & {
  id: string;
  label: string;
  error?: FieldError;
  hint?: string;
};

/**
 * Label + input + hint + error, wired for screen readers. Use with React Hook Form:
 * `<FormField id="name" label="Name" error={errors.name} {...register('name')} />`.
 */
export const FormField = ({ id, label, error, hint, ...input }: FormFieldProps) => {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...input}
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
