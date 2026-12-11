import { Square } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Run, RunStatus } from '@/api/runs';
import { ErrorState } from '@/components/shared/state-views';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import { RUNTIME_LABELS } from '@/utils/server-runtime';

/** The editor's handle on server-side runs (D-47); the screen owns the API calls. */
export type ServerRunControls = {
  run: Run | null;
  starting: boolean;
  error: unknown;
  /** Queues a run of the saved files; the editor saves first. Rejects on failure (shown via `error`). */
  onStart: () => Promise<unknown>;
  onCancel: () => void;
  /** Set when this deployment has server runs off (D-58): Run explains why instead of queueing. */
  disabledReason?: string;
};

/** A queued run older than this is probably waiting for a worker that is not running. */
export const WORKER_WAIT_MS = 10_000;

const STATUS_LABELS: Record<RunStatus, string> = {
  queued: 'Queued',
  running: 'Running',
  succeeded: 'Succeeded',
  failed: 'Failed',
  'timed-out': 'Timed out',
  cancelled: 'Cancelled',
};

const useNow = (active: boolean) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
};

const Stream = ({
  label,
  text,
  truncated,
  error,
}: {
  label: string;
  text: string;
  truncated: boolean;
  error?: boolean;
}) => {
  if (!text) return null;
  return (
    <section aria-label={label}>
      <h3 className="text-muted-foreground px-3 pt-2 text-xs font-medium">{label}</h3>
      <pre
        className={cn(
          'px-3 py-1 font-mono text-xs whitespace-pre-wrap',
          error && 'text-destructive'
        )}
      >
        {text}
      </pre>
      {truncated ? <p className="text-muted-foreground px-3 text-xs">Output cut at 1 MB.</p> : null}
    </section>
  );
};

/**
 * Server-side run output (FR-RUN-03/04): status, Cancel, stdout and stderr as plain text. The code ran in an
 * isolated container (D-48); nothing here executes it.
 */
export const RunOutput = ({ controls }: { controls: ServerRunControls }) => {
  const { run, starting, error, onCancel } = controls;
  const active = run?.status === 'queued' || run?.status === 'running';
  const now = useNow(run?.status === 'queued');

  if (error) return <ErrorState error={error} />;
  if (controls.disabledReason && !run) {
    return (
      <p role="status" className="text-muted-foreground p-3 text-sm">
        {controls.disabledReason}
      </p>
    );
  }
  if (!run) {
    return (
      <p className="text-muted-foreground p-3 text-sm">
        {starting
          ? 'Starting the run…'
          : 'Run (Ctrl+Enter) saves your changes and runs the saved files in an isolated container with no network.'}
      </p>
    );
  }

  const waiting = run.status === 'queued' && now - Date.parse(run.queuedAt) > WORKER_WAIT_MS;
  const result = run.result;
  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-1.5 text-xs">
        <span className="font-medium">{RUNTIME_LABELS[run.runtime]}</span>
        {run.entryPath ? <span className="font-mono">{run.entryPath}</span> : null}
        <Badge
          role="status"
          variant={run.status === 'succeeded' ? 'success' : 'muted'}
          className={cn(['failed', 'timed-out'].includes(run.status) && 'text-destructive')}
        >
          {STATUS_LABELS[run.status]}
        </Badge>
        {result ? (
          <span className="text-muted-foreground">
            {result.exitCode === null ? 'no exit code' : `exit code ${result.exitCode}`} ·{' '}
            {(result.durationMs / 1000).toFixed(1)} s
          </span>
        ) : null}
        {active ? (
          <Button
            size="sm"
            variant="outline"
            className="ml-auto"
            disabled={run.cancelRequested}
            onClick={onCancel}
          >
            <Square aria-hidden /> {run.cancelRequested ? 'Cancelling…' : 'Cancel'}
          </Button>
        ) : null}
      </div>
      {waiting ? (
        <p role="alert" className="text-muted-foreground px-3 py-2 text-sm">
          Waiting for a worker… No worker has picked this run up yet; check that the execution
          worker is running.
        </p>
      ) : null}
      {run.status === 'timed-out' ? (
        <p className="text-destructive px-3 py-2 text-sm">
          Stopped after {run.timeoutMs / 1000} s (the time limit).
        </p>
      ) : null}
      {result && !result.stdout && !result.stderr ? (
        <p className="text-muted-foreground px-3 py-2 text-sm">No output.</p>
      ) : null}
      {result ? (
        <>
          <Stream label="Output" text={result.stdout} truncated={result.stdoutTruncated} />
          <Stream label="Errors" text={result.stderr} truncated={result.stderrTruncated} error />
        </>
      ) : null}
    </div>
  );
};
