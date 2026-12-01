import { Printer } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Marks the printable part of a page. With the CSS below, printing shows only this element.
 * Use `break-inside-avoid` on rows and `break-before-page` on sections.
 */
export function Printable({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section data-printable className="print:m-0 print:p-0">
      <h1 className="hidden text-xl font-semibold print:block">{title}</h1>
      {children}
    </section>
  );
}

export function PrintButton({ label = 'Print' }: { label?: string }) {
  return (
    <button type="button" className="inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent disabled:opacity-50 print:hidden" onClick={() => window.print()}>
      <Printer aria-hidden className="size-4" /> {label}
    </button>
  );
}
