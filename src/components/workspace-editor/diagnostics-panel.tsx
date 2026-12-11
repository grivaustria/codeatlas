import { AlertTriangle, CircleX, Info } from 'lucide-react';
import type { Diagnostic, DiagnosticSeverity } from './editor-surface';

type DiagnosticsPanelProps = {
  diagnostics: Diagnostic[];
  onSelect: (diagnostic: Diagnostic) => void;
};

const ICONS: Record<DiagnosticSeverity, typeof Info> = {
  error: CircleX,
  warning: AlertTriangle,
  info: Info,
};

const TONES: Record<DiagnosticSeverity, string> = {
  error: 'text-destructive',
  warning: 'text-warning',
  info: 'text-muted-foreground',
};

/** Compile diagnostics grouped by file; selecting one jumps to it in the editor. */
export const DiagnosticsPanel = ({ diagnostics, onSelect }: DiagnosticsPanelProps) => {
  if (diagnostics.length === 0) {
    return <p className="text-muted-foreground p-3 text-sm">No problems found.</p>;
  }

  const byFile = new Map<string, Diagnostic[]>();
  diagnostics.forEach((d) => byFile.set(d.path, [...(byFile.get(d.path) ?? []), d]));

  return (
    <ul className="flex flex-col gap-2 p-2 text-sm" aria-label="Problems">
      {[...byFile.entries()].map(([path, items]) => (
        <li key={path}>
          <p className="font-mono text-xs font-semibold">
            {path} <span className="text-muted-foreground font-normal">({items.length})</span>
          </p>
          <ul>
            {items.map((d) => {
              const Icon = ICONS[d.severity];
              return (
                <li key={`${d.line}:${d.column}:${d.message}`}>
                  <button
                    type="button"
                    onClick={() => onSelect(d)}
                    className="hover:bg-accent focus-visible:ring-ring/50 flex w-full items-start gap-2 rounded-sm px-2 py-0.5 text-left outline-none focus-visible:ring-2"
                  >
                    <Icon className={`mt-0.5 size-3.5 shrink-0 ${TONES[d.severity]}`} aria-hidden />
                    <span className="sr-only">{d.severity}:</span>
                    <span className="flex-1">{d.message}</span>
                    <span className="text-muted-foreground shrink-0 font-mono text-xs">
                      {d.line}:{d.column}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
};
