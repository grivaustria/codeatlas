import { useState } from 'react';
import type { ConsoleLevel, ConsoleLine, PreviewStatus } from '@/components/preview/preview-types';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/cn';
import { DiagnosticsPanel } from './diagnostics-panel';
import { RunOutput, type ServerRunControls } from './run-output';
import type { Diagnostic } from './editor-surface';

type Tab = 'problems' | 'console' | 'run';

type BottomPanelProps = {
  problems: Diagnostic[];
  console: ConsoleLine[];
  status: PreviewStatus;
  onSelectProblem: (problem: Diagnostic) => void;
  /** Server-side runs (C#, Python, SQL; D-47): adds the Run tab. */
  serverRun?: ServerRunControls;
  /** Counts Run presses refused because server runs are off (D-58); each one brings the Run tab forward. */
  refusedRuns?: number;
};

const STATUS_LABELS: Record<PreviewStatus, string> = {
  loading: 'Preview: loading',
  running: 'Preview: running',
  ready: 'Preview: ready',
  timeout: 'Preview: timed out',
  error: 'Preview: error',
  missing: 'Nothing to preview',
};

const LEVEL_TONES: Record<ConsoleLevel, string> = {
  log: '',
  info: 'text-muted-foreground',
  warn: 'text-warning',
  error: 'text-destructive',
};

/** Problems (compile diagnostics, preview errors, blocked packages), the preview console and server runs (FR-RUN-03). */
export const BottomPanel = (props: BottomPanelProps) => {
  const { problems, console, status, onSelectProblem, serverRun, refusedRuns } = props;
  const [tab, setTab] = useState<Tab>('problems');
  // A new run (or a run starting) brings its tab forward: state adjusted during render, no effect.
  const runKey =
    serverRun?.run?.uid ??
    (serverRun?.starting ? 'starting' : refusedRuns ? `refused-${refusedRuns}` : null);
  const [seenRun, setSeenRun] = useState(runKey);
  if (runKey !== seenRun) {
    setSeenRun(runKey);
    if (runKey) setTab('run');
  }
  const tabs: { id: Tab; label: string }[] = [
    { id: 'problems', label: `Problems (${problems.length})` },
    { id: 'console', label: `Console (${console.length})` },
    ...(serverRun ? [{ id: 'run' as const, label: 'Run' }] : []),
  ];

  return (
    <section aria-label="Output" className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-1 border-b px-2 text-xs">
        <div role="tablist" aria-label="Output" className="flex">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'focus-visible:ring-ring/50 -mb-px border-b-2 px-2 py-1.5 outline-none focus-visible:ring-2',
                tab === t.id
                  ? 'border-primary font-semibold'
                  : 'text-muted-foreground border-transparent'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Badge
          role="status"
          variant={status === 'error' || status === 'timeout' ? 'outline' : 'muted'}
          className={cn('ml-auto', status === 'error' && 'text-destructive')}
        >
          {STATUS_LABELS[status]}
        </Badge>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {tab === 'run' && serverRun ? (
          <RunOutput controls={serverRun} />
        ) : tab === 'problems' ? (
          <DiagnosticsPanel diagnostics={problems} onSelect={onSelectProblem} />
        ) : console.length === 0 ? (
          <p className="text-muted-foreground p-3 text-sm">No console output yet.</p>
        ) : (
          <ol aria-label="Console output" className="font-mono text-xs">
            {console.map((line) => (
              <li
                key={line.id}
                className={cn('border-b px-3 py-0.5 whitespace-pre-wrap', LEVEL_TONES[line.level])}
              >
                <span className="sr-only">{line.level}: </span>
                {line.text}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
};
