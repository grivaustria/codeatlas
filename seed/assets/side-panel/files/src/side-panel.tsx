import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

type SidePanelProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Room for a form and its preview side by side. */
  wide?: boolean;
};

/** Open panels, innermost last: Escape closes only the innermost one. */
const openPanels: string[] = [];

export function SidePanel({ title, onClose, children, footer, wide = false }: SidePanelProps) {
  const titleId = useId();
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  // Registered once per panel, so the stack keeps the opening order.
  useEffect(() => {
    openPanels.push(titleId);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && openPanels[openPanels.length - 1] === titleId) close.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      openPanels.splice(openPanels.indexOf(titleId), 1);
    };
  }, [titleId]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-background/70"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex h-full w-full ${wide ? 'max-w-6xl' : 'max-w-2xl'} flex-col border-l bg-card shadow-2xl`}
      >
        <header className="flex items-center justify-between gap-4 border-b px-5 py-4">
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-md p-1.5 hover:bg-accent">
            <X aria-hidden="true" className="size-4" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer ? <footer className="border-t px-5 py-4">{footer}</footer> : null}
      </section>
    </div>
  );
}
