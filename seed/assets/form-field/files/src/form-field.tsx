import type { ComponentProps } from 'react';
import type { FieldError } from 'react-hook-form';

type FormFieldProps = ComponentProps<'input'> & {
  id: string;
  label: string;
  error?: FieldError;
  hint?: string;
};

/** `<FormField id="name" label="Name" error={errors.name} {...register('name')} />` */
export function FormField({ id, label, error, hint, className, ...input }: FormFieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy || undefined} className={`w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/30 aria-invalid:border-destructive ${className ?? ''}`} {...input} />
      {hint ? <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p> : null}
      {error?.message ? <p id={`${id}-error`} role="alert" className="text-xs text-destructive">{error.message}</p> : null}
    </div>
  );
}
