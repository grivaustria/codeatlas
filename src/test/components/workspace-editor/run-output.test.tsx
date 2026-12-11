import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Run } from '@/api/runs';
import { RunOutput, type ServerRunControls } from '@/components/workspace-editor/run-output';

const run = (overrides: Partial<Run> = {}): Run => {
  return {
    uid: 'r1',
    runtime: 'python',
    status: 'succeeded',
    entryPath: 'main.py',
    timeoutMs: 15000,
    queuedAt: new Date().toISOString(),
    startedAt: null,
    finishedAt: null,
    cancelRequested: false,
    result: {
      exitCode: 0,
      durationMs: 1234,
      stdout: 'hello\n',
      stderr: '',
      stdoutTruncated: false,
      stderrTruncated: false,
    },
    ...overrides,
  };
};

const controls = (overrides: Partial<ServerRunControls> = {}): ServerRunControls => {
  return {
    run: null,
    starting: false,
    error: null,
    onStart: vi.fn(),
    onCancel: vi.fn(),
    ...overrides,
  };
};

describe('RunOutput', () => {
  it('explains Run before the first run', () => {
    render(<RunOutput controls={controls()} />);
    expect(screen.getByText(/isolated container with no network/)).toBeInTheDocument();
  });

  it('shows a finished run with its exit code, duration and output as text', () => {
    render(
      <RunOutput
        controls={controls({
          run: run({
            status: 'failed',
            result: {
              exitCode: 1,
              durationMs: 2500,
              stdout: '<b>not html</b>',
              stderr: 'Traceback: boom',
              stdoutTruncated: true,
              stderrTruncated: false,
            },
          }),
        })}
      />
    );
    expect(screen.getByRole('status')).toHaveTextContent('Failed');
    expect(screen.getByText(/exit code 1 · 2.5 s/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Output' })).toHaveTextContent('<b>not html</b>');
    expect(screen.getByRole('region', { name: 'Errors' })).toHaveTextContent('Traceback: boom');
    expect(screen.getByText('Output cut at 1 MB.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cancel/ })).toBeNull();
  });

  it('offers Cancel while a run is active and explains a timeout', async () => {
    const onCancel = vi.fn();
    const { rerender } = render(
      <RunOutput controls={controls({ run: run({ status: 'running', result: null }), onCancel })} />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();

    rerender(
      <RunOutput
        controls={controls({
          run: run({ status: 'running', result: null, cancelRequested: true }),
          onCancel,
        })}
      />
    );
    expect(screen.getByRole('button', { name: /Cancelling/ })).toBeDisabled();

    rerender(<RunOutput controls={controls({ run: run({ status: 'timed-out' }) })} />);
    expect(screen.getByText('Stopped after 15 s (the time limit).')).toBeInTheDocument();
  });

  it('says when no worker has picked a queued run up', () => {
    const old = new Date(Date.now() - 30_000).toISOString();
    render(
      <RunOutput
        controls={controls({ run: run({ status: 'queued', result: null, queuedAt: old }) })}
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Waiting for a worker');
  });
});
