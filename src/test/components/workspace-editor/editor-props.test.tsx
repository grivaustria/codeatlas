import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '@/api/client';
import type { VersionProperty } from '@/api/versions';
import type { Workspace } from '@/api/workspaces';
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

const properties: VersionProperty[] = [
  {
    name: 'open',
    label: 'Open',
    kind: 'boolean',
    schema: null,
    defaultValue: false,
    isRequired: false,
  },
];

const renderEditor = (workspace: Workspace, props?: VersionProperty[]) => {
  renderWithQuery(
    <WorkspaceEditor
      workspace={workspace}
      onSave={vi.fn(async () => workspace)}
      onSessionChange={vi.fn()}
      onTemplateChange={vi.fn(async () => undefined)}
      surface={PlainSurface}
      previewFrame={PlainFrame}
      properties={props}
    />
  );
};

const react = workspaceFixture({
  files: [workspaceFile('preview.tsx', 'export default (p: { open: boolean }) => null;')],
  folders: [],
});

describe('WorkspaceEditor props and viewports', () => {
  it("feeds the base version's properties to the preview and hides the panel on request", async () => {
    renderEditor(react, properties);
    await waitFor(() =>
      expect(screen.getByLabelText('Preview props')).toHaveTextContent('{"open":false}')
    );

    await userEvent.click(screen.getByLabelText('Open'));
    await waitFor(() =>
      expect(screen.getByLabelText('Preview props')).toHaveTextContent('{"open":true}')
    );

    await userEvent.click(screen.getByRole('button', { name: /Props/ }));
    expect(screen.queryByLabelText('Open')).not.toBeInTheDocument();
  });

  it('changes the frame width with the viewport presets, and has no Props without properties', async () => {
    renderEditor(react);
    await screen.findByRole('region', { name: 'Preview frame' });
    expect(screen.queryByRole('button', { name: /Props/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Tablet' }));
    expect(screen.getByTestId('preview-viewport')).toHaveStyle({ width: '768px' });
    await userEvent.click(screen.getByRole('button', { name: 'Full' }));
    expect(screen.getByTestId('preview-viewport').style.width).toBe('');
  });

  it('hides Reset when no reset handler is given (scratch projects)', async () => {
    renderEditor(workspaceFixture({ kind: 'scratch' }));
    await screen.findByRole('button', { name: 'Editor settings' });
    expect(screen.queryByRole('button', { name: 'Reset to the current version' })).toBeNull();
  });
});
