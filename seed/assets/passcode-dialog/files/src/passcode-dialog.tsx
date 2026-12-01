import { useId, useRef, useState, type FormEvent } from 'react';
import { KeyRound, LoaderCircle, X } from 'lucide-react';
import { useDialog } from './use-dialog';

type PasscodeDialogProps = {
  title: string;
  description: string;
  length: number;
  /** Resolves when accepted; rejects with anything `messageFor` can describe. */
  onSubmit: (passcode: string) => Promise<void>;
  onClose: () => void;
  /** Turns a rejection into a sentence; defaults to a generic message. */
  messageFor?: (error: unknown) => string;
};

const defaultMessage = () => 'That did not work. Check the passcode and try again.';

export function PasscodeDialog({ title, description, length, onSubmit, onClose, messageFor = defaultMessage }: PasscodeDialogProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const hintId = useId();
  useDialog(panel, onClose, input);
  const complete = passcode.length === length;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!complete || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(passcode);
    } catch (caught) {
      setError(messageFor(caught));
      setPasscode('');
      setBusy(false);
      input.current?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4 backdrop-blur-sm"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <KeyRound aria-hidden="true" className="size-5 text-primary" />
            <h2 id={titleId} className="mt-3 text-lg font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1.5 hover:bg-accent">
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-5">
          <label htmlFor={`${titleId}-passcode`} className="sr-only">Passcode</label>
          <input
            ref={input}
            id={`${titleId}-passcode`}
            type="password"
            autoComplete="current-password"
            maxLength={length}
            value={passcode}
            onChange={(event) => {
              setPasscode(event.target.value);
              setError(null);
            }}
            aria-describedby={hintId}
            aria-invalid={error ? true : undefined}
            className="w-full rounded-lg border bg-background px-3 py-2.5 font-mono tracking-[0.3em] outline-none focus:border-ring"
          />
          <p id={hintId} className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span role={error ? 'alert' : undefined} className={error ? 'text-destructive' : ''}>
              {error ?? `${length} characters`}
            </span>
            <span aria-hidden="true" className="font-mono">{passcode.length} of {length}</span>
          </p>
          <button type="submit" disabled={!complete || busy} className="mt-5 w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40">
            {busy ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
            Unlock
          </button>
        </form>
      </div>
    </div>
  );
}
