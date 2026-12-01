import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '@/api/client';
import type { Run } from '@/api/runs';
import { ScratchWorkspacePage } from '@/pages/scratch/workspace';
import { PlainFrame } from '@/test/components/preview/plain-frame';
import { PlainSurface } from '@/test/components/workspace-editor/plain-surface';
import { result, workspaceFile, workspaceFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiRequest: vi.fn(),
}));
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const request = vi.mocked(apiRequest);

const scratch = workspaceFixture({
  uid: 's1',
  name: 'Python sketch',
  kind: 'scratch',
  template: null,
  assetUid: null,
  assetSlug: null,
  baseVersion: null,
  currentVersion: null,
  files: [workspaceFile('main.py', "print('hello')")],
  folders: [],
  session: {
    openTabs: ['main.py'],
    activeFilePath: 'main.py',
    layout: null,
    lastOpenedAt: '2026-12-01T00:00:00Z',
  },
});

const queued: Run = {
  uid: 'r1',
  runtime: 'python',
  status: 'queued',
  entryPath: 'main.py',
  timeoutMs: 15000,
  queuedAt: new Date().toISOString(),
  startedAt: null,
  finishedAt: null,
  cancelRequested: false,
  result: null,
};

const done: Run = {
  ...queued,
  status: 'succeeded',
  result: {
    exitCode: 0,
    durationMs: 800,
    stdout: 'hello\n',
    stderr: '',
    stdoutTruncated: false,
    stderrTruncated: false,
  },
};

beforeEach(() => {
  request.mockReset();
  let polls = 0;
  request.mockImplementation(async (path: string) => {
    if (path === '/api/workspaces/s1') return result(scratch);
    if (path === '/api/workspaces/s1/runs') return result(queued);
    if (path === '/api/runs/r1') {
      polls += 1;
      return result(polls < 2 ? { ...queued, status: 'running' } : done);
    }
    return result([]);
  });
});

describe('Scratch editor → server run', () => {
  it('queues the saved files, polls the run and shows its output', async () => {
    const user = userEvent.setup();
    renderWithQuery(
      <ScratchWorkspacePage uid="s1" surface={PlainSurface} previewFrame={PlainFrame} />
    );
    await screen.findByLabelText('Code of main.py');
    await user.click(screen.getByRole('button', { name: /^Run/ }));

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith('/api/workspaces/s1/runs', {
        method: 'POST',
        auth: true,
      })
    );
    expect(await screen.findByText(/exit code 0/, {}, { timeout: 5000 })).toBeInTheDocument();
    const outputs = screen.getAllByRole('region', { name: 'Output' });
    expect(outputs.some((region) => region.textContent?.includes('hello'))).toBe(true);
    expect(screen.getByText('Succeeded')).toBeInTheDocument();
  });
});
