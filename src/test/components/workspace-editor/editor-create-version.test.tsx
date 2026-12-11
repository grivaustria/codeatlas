import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '@/api/client';
import type { Workspace } from '@/api/workspaces';
import { WorkspaceEditor } from '@/components/workspace-editor/workspace-editor';
import { PlainFrame } from '@/test/components/preview/plain-frame';
import { result, versionFixture, workspaceFile, workspaceFixture } from '@/test/fixtures';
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

const workspace = workspaceFixture({
  revision: 4,
  files: [workspaceFile('preview.tsx', 'export default () => null;')],
  folders: [],
  session: {
    openTabs: ['preview.tsx'],
    activeFilePath: 'preview.tsx',
    layout: null,
    lastOpenedAt: '2026-12-01T00:00:00Z',
  },
});

const renderEditor = (overrides: Partial<Workspace> = {}) => {
  const ws = { ...workspace, ...overrides };
  const onSave = vi.fn(async () => ({ ...ws, revision: 5 }));
  const onCreateVersion = vi.fn(async () => versionFixture({ version: '1.1.0' }));
  renderWithQuery(
    <WorkspaceEditor
      workspace={ws}
      onSave={onSave}
      onSessionChange={vi.fn()}
      onTemplateChange={vi.fn(async () => undefined)}
      onCreateVersion={ws.kind === 'asset' ? onCreateVersion : undefined}
      surface={PlainSurface}
      previewFrame={PlainFrame}
    />
  );
  return { onSave, onCreateVersion };
};

describe('WorkspaceEditor → Create version', () => {
  it('saves unsaved drafts first, then creates the version from the saved revision', async () => {
    const user = userEvent.setup();
    const { onSave, onCreateVersion } = renderEditor();
    const code = await screen.findByLabelText('Code of preview.tsx');
    fireEvent.change(code, { target: { value: 'export default () => 1;' } });

    await user.click(screen.getByRole('button', { name: /Create version/ }));
    expect(onSave).toHaveBeenCalledTimes(1);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('1.0.2');

    await user.click(screen.getByRole('radio', { name: /Minor/ }));
    await user.type(screen.getByLabelText('What changed? (optional)'), 'Counter starts at one');
    await user.click(screen.getByRole('button', { name: 'Create version' }));
    await waitFor(() =>
      expect(onCreateVersion).toHaveBeenCalledWith({
        bump: 'minor',
        changeDescription: 'Counter starts at one',
        revision: 5,
      })
    );
    expect(await screen.findByText(/Version 1.1.0 created/)).toBeInTheDocument();
  });

  it('opens from Ctrl+Shift+S without saving when nothing changed', async () => {
    const { onSave } = renderEditor();
    const code = await screen.findByLabelText('Code of preview.tsx');
    fireEvent.keyDown(code, { key: 'S', ctrlKey: true, shiftKey: true });
    expect(await screen.findByRole('dialog')).toHaveTextContent('Create a version');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('has no Create version for scratch projects', async () => {
    renderEditor({ kind: 'scratch' });
    await screen.findByLabelText('Code of preview.tsx');
    expect(screen.queryByRole('button', { name: /Create version/ })).toBeNull();
  });
});
