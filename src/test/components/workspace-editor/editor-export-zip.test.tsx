import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '@/api/client';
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

const workspace = workspaceFixture({
  revision: 2,
  files: [workspaceFile('preview.tsx', 'export default () => null;')],
  folders: [],
  session: {
    openTabs: ['preview.tsx'],
    activeFilePath: 'preview.tsx',
    layout: null,
    lastOpenedAt: '2026-12-01T00:00:00Z',
  },
});

const renderEditor = (withExport = true) => {
  const order: string[] = [];
  const onSave = vi.fn(async () => {
    order.push('save');
    return { ...workspace, revision: 3 };
  });
  const onExportZip = vi.fn(async () => {
    order.push('export');
  });
  renderWithQuery(
    <WorkspaceEditor
      workspace={workspace}
      onSave={onSave}
      onSessionChange={vi.fn()}
      onTemplateChange={vi.fn(async () => undefined)}
      onExportZip={withExport ? onExportZip : undefined}
      surface={PlainSurface}
      previewFrame={PlainFrame}
    />
  );
  return { onSave, onExportZip, order };
};

describe('WorkspaceEditor → Download ZIP', () => {
  it('saves unsaved drafts first, then downloads the saved files', async () => {
    const user = userEvent.setup();
    const { order } = renderEditor();
    fireEvent.change(await screen.findByLabelText('Code of preview.tsx'), {
      target: { value: 'export default () => 1;' },
    });
    await user.click(screen.getByRole('button', { name: 'Download the project as a ZIP' }));
    await waitFor(() => expect(order).toEqual(['save', 'export']));
  });

  it('downloads straight away when nothing changed', async () => {
    const user = userEvent.setup();
    const { onSave, onExportZip } = renderEditor();
    await screen.findByLabelText('Code of preview.tsx');
    await user.click(screen.getByRole('button', { name: 'Download the project as a ZIP' }));
    await waitFor(() => expect(onExportZip).toHaveBeenCalledTimes(1));
    expect(onSave).not.toHaveBeenCalled();
  });

  it('has no ZIP button without an export handler', async () => {
    renderEditor(false);
    await screen.findByLabelText('Code of preview.tsx');
    expect(screen.queryByRole('button', { name: 'Download the project as a ZIP' })).toBeNull();
  });
});
