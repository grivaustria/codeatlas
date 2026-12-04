// Server-side runs (FR-RUN-04, D-47…D-49). Output is untrusted text: shown as text only.

export type RunRuntime = 'dotnet' | 'python' | 'sql';

export type RunStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'timed-out' | 'cancelled';

export type RunResult = {
  exitCode: number | null;
  durationMs: number;
  stdout: string;
  stderr: string;
  stdoutTruncated: boolean;
  stderrTruncated: boolean;
};

/** Whether this deployment accepts server-side runs (D-58). */
export type RunAvailability = { enabled: boolean };

export type Run = {
  uid: string;
  runtime: RunRuntime;
  status: RunStatus;
  entryPath: string | null;
  timeoutMs: number;
  queuedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  cancelRequested: boolean;
  result: RunResult | null;
};
