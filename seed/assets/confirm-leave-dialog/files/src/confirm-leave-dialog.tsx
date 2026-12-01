import { useEffect, useId, useRef } from 'react';
import { LogOut } from 'lucide-react';

type ConfirmLeaveDialogProps = {
  title?: string;
  message?: string;
  leaveLabel?: string;
  onStay: () => void;
  onLeave: () => void;
  busy?: boolean;
};

/** Asked before leaving: "Stay here" has focus, Escape stays, the primary action leaves. */
export function ConfirmLeaveDialog({
  title = 'Leave this page?',
  message = 'Unsaved changes are lost.',
  leaveLabel = 'Leave',
  onStay,
  onLeave,
  busy = false,
}: ConfirmLeaveDialogProps) {
  const titleId = useId();
  const textId = useId();
  const stay = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    stay.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onStay();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onStay]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4 backdrop-blur-sm">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
        className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-2xl"
      >
        <LogOut aria-hidden="true" className="size-5 text-muted-foreground" />
        <h2 id={titleId} className="mt-3 text-lg font-semibold">
          {title}
        </h2>
        <p id={textId} className="mt-2 text-sm text-muted-foreground">
          {message}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button ref={stay} type="button" className="inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40" onClick={onStay} disabled={busy}>
            Stay here
          </button>
          <button type="button" className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40" onClick={onLeave} disabled={busy}>
            {busy ? 'Leaving…' : leaveLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
