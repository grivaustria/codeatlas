import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '@/api/client';
import type { WorkspaceFile } from '@/api/workspaces';
import { WorkspaceEditor } from '@/components/workspace-editor/workspace-editor';
import { PlainFrame } from '@/test/components/preview/plain-frame';
import { result, workspaceFile, workspaceFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';
import { PlainSurface } from './plain-surface';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiRequest: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(apiRequest).mockReset();
  vi.mocked(apiRequest).mockResolvedValue(result([]));
});

const renderEditor = (files: WorkspaceFile[], disabledReason?: string) => {
  const first = files[0].path;
  const workspace = workspaceFixture({
    files,
    folders: [],
    session: {
      openTabs: [first],
      activeFilePath: first,
      layout: null,
      lastOpenedAt: '2026-12-01T00:00:00Z',
    },
  });
  const order: string[] = [];
  const onSave = vi.fn(async () => {
    order.push('save');
    return { ...workspace, revision: workspace.revision + 1 };
  });
  const onStart = vi.fn(async () => {
    order.push('start');
  });
  renderWithQuery(
    <WorkspaceEditor
      workspace={workspace}
      onSave={onSave}
      onSessionChange={vi.fn()}
      onTemplateChange={vi.fn(async () => undefined)}
      serverRun={{
        run: null,
        starting: false,
        error: null,
        onStart,
        onCancel: vi.fn(),
        disabledReason,
      }}
      surface={PlainSurface}
      previewFrame={PlainFrame}
    />
  );
  return { onSave, onStart, order };
};

describe('WorkspaceEditor → Run on the server', () => {
  it('saves, then queues a run for a Python project and offers the Run tab', async () => {
    const user = userEvent.setup();
    const { order } = renderEditor([workspaceFile('main.py', "print('hi')")]);
    fireEvent.change(await screen.findByLabelText('Code of main.py'), {
      target: { value: "print('hello')" },
    });
    await user.click(screen.getByRole('button', { name: /^Run/ }));
    await waitFor(() => expect(order).toEqual(['save', 'start']));
    expect(screen.getByRole('tab', { name: 'Run' })).toBeInTheDocument();
  });

  it('queues from Ctrl+Enter too', async () => {
    const { onStart } = renderEditor([workspaceFile('Program.cs', 'Console.WriteLine(1);')]);
    fireEvent.keyDown(await screen.findByLabelText('Code of Program.cs'), {
      key: 'Enter',
      ctrlKey: true,
    });
    await waitFor(() => expect(onStart).toHaveBeenCalledTimes(1));
  });

  it('keeps web projects in the preview', async () => {
    const user = userEvent.setup();
    const { onStart } = renderEditor([workspaceFile('preview.tsx', 'export default () => null;')]);
    await screen.findByLabelText('Code of preview.tsx');
    await user.click(screen.getByRole('button', { name: /^Run/ }));
    expect(onStart).not.toHaveBeenCalled();
  });

  it('with server runs off, neither saves nor queues and the Run tab says why', async () => {
    const user = userEvent.setup();
    const { order } = renderEditor([workspaceFile('main.py', "print('hi')")], 'Runs are off here.');
    await screen.findByLabelText('Code of main.py');
    await user.click(screen.getByRole('button', { name: /^Run/ }));
    expect(await screen.findByRole('tab', { name: 'Run', selected: true })).toBeInTheDocument();
    expect(screen.getByText('Runs are off here.')).toHaveAttribute('role', 'status');
    expect(order).toEqual([]);
  });
});
