import { useEffect, useRef, useState, type FormEvent } from 'react';

export type FieldKind = 'text' | 'textarea' | 'number' | 'select' | 'checkbox';

export type FieldSpec<T> = {
  name: keyof T & string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  maxLength?: number;
  options?: { value: string; label: string }[];
  hint?: string;
};

export type DialogMode = 'create' | 'edit' | 'view';

type ResourceDialogProps<T extends Record<string, unknown>> = {
  open: boolean;
  mode: DialogMode;
  title: string;
  fields: FieldSpec<T>[];
  initial: T;
  onClose: () => void;
  /** Reject with an Error to show its message; resolve to close. */
  onSave: (values: T) => Promise<void>;
};

function problem<T>(spec: FieldSpec<T>, value: unknown): string | null {
  const text = typeof value === 'string' ? value.trim() : value;
  if (spec.required && (text === '' || text === null || text === undefined)) return `${spec.label} is required.`;
  if (spec.maxLength && typeof text === 'string' && text.length > spec.maxLength) return `At most ${spec.maxLength} characters.`;
  return null;
}

/** Native <dialog>: focus handling, Escape and the backdrop come from the browser. */
export function ResourceDialog<T extends Record<string, unknown>>({ open, mode, title, fields, initial, onClose, onSave }: ResourceDialogProps<T>) {
  const ref = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const readOnly = mode === 'view';

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setValues(initial);
      setErrors({});
      setFailure(null);
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, initial]);

  const set = (name: string, value: unknown) => setValues((v) => ({ ...v, [name]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = Object.fromEntries(fields.flatMap((f) => {
      const p = problem(f, values[f.name]);
      return p ? [[f.name, p]] : [];
    }));
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setFailure(null);
    try {
      await onSave(values);
      onClose();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Saving failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="resource-dialog-title" className="w-full max-w-lg rounded-xl border bg-card p-6 backdrop:bg-background/70">
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <h2 id="resource-dialog-title" className="text-lg font-semibold">{title}</h2>
        {fields.map((f) => {
          const id = `field-${f.name}`;
          const error = errors[f.name];
          const value = values[f.name];
          const common = { id, disabled: readOnly || busy, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : undefined };
          return (
            <div key={f.name} className="flex flex-col gap-1.5">
              {f.kind === 'checkbox' ? (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" {...common} checked={value === true} onChange={(e) => set(f.name, e.target.checked)} />
                  {f.label}
                </label>
              ) : (
                <>
                  <label htmlFor={id} className="text-sm font-medium">{f.label}{f.required ? ' *' : ''}</label>
                  {f.kind === 'textarea' ? (
                    <textarea {...common} className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/30 aria-invalid:border-destructive" value={String(value ?? '')} onChange={(e) => set(f.name, e.target.value)} />
                  ) : f.kind === 'select' ? (
                    <select {...common} className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/30 aria-invalid:border-destructive" value={String(value ?? '')} onChange={(e) => set(f.name, e.target.value)}>
                      <option value="">Choose…</option>
                      {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : (
                    <input
                      {...common}
                      type={f.kind === 'number' ? 'number' : 'text'}
                      className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/30 aria-invalid:border-destructive"
                      value={String(value ?? '')}
                      onChange={(e) => set(f.name, f.kind === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value)}
                    />
                  )}
                </>
              )}
              {f.hint ? <p className="text-xs text-muted-foreground">{f.hint}</p> : null}
              {error ? <p id={`${id}-error`} role="alert" className="text-xs text-destructive">{error}</p> : null}
            </div>
          );
        })}
        {failure ? <p role="alert" className="text-sm text-destructive">{failure}</p> : null}
        <div className="flex justify-end gap-2">
          <button type="button" className="inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:opacity-50" onClick={onClose}>{readOnly ? 'Close' : 'Cancel'}</button>
          {readOnly ? null : <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50" disabled={busy}>{busy ? 'Saving…' : mode === 'create' ? 'Create' : 'Save'}</button>}
        </div>
      </form>
    </dialog>
  );
}
