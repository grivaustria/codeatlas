import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '@/api/client';
import type { Workspace } from '@/api/workspaces';
import { WorkspaceEditor } from '@/components/workspace-editor/workspace-editor';
import { PlainFrame } from '@/test/components/preview/plain-frame';
import { result, workspaceFile, workspaceFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';
import { PlainSurface } from './plain-surface';
import { surfaceCommands } from './surface-commands';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiRequest: vi.fn(),
}));

// The preview panel reads the allow-list; nothing else in the editor calls the API.
beforeEach(() => {
  vi.mocked(apiRequest).mockReset();
  vi.mocked(apiRequest).mockResolvedValue(result([]));
});

const openTabs = () => within(screen.getByRole('tablist', { name: 'Open files' }));

const session = {
  openTabs: ['src/format-bytes.ts', 'README.md'],
  activeFilePath: 'README.md',
  layout: { columns: { explorer: 25, editor: 75, preview: 0 }, rows: { main: 70, bottom: 30 } },
  lastOpenedAt: '2026-12-01T00:00:00Z',
};

/**
 * jsdom gives every element a zero-size box, so the panel library reads each pointerdown as a grab of a
 * resize handle and cancels it (no focus). Focus the field directly and type without the click.
 */
const typeInto = async (element: HTMLElement, text: string) => {
  element.focus();
  if (element instanceof HTMLTextAreaElement)
    element.setSelectionRange(element.value.length, element.value.length);
  await userEvent.type(element, text, { skipClick: true });
};

const renderEditor = (overrides: Partial<Workspace> = {}) => {
  const workspace = workspaceFixture({ session, ...overrides });
  const onSave = vi.fn(async (input: { files: { path: string; content: string }[] }) =>
    workspaceFixture({
      revision: workspace.revision + 1,
      files: input.files.map((f) => workspaceFile(f.path, f.content)),
    })
  );
  const onSessionChange = vi.fn();
  const onReset = vi.fn(async () =>
    workspaceFixture({ revision: 9, files: [workspaceFile('only.ts', 'x')] })
  );
  const onTemplateChange = vi.fn(async () => undefined);
  renderWithQuery(
    <WorkspaceEditor
      workspace={workspace}
      onSave={onSave}
      onSessionChange={onSessionChange}
      onReset={onReset}
      surface={PlainSurface}
      previewFrame={PlainFrame}
      onTemplateChange={onTemplateChange}
    />
  );
  return { onSave, onSessionChange, onReset, onTemplateChange };
};

describe('WorkspaceEditor', () => {
  it('restores the open tabs, the active file and the panel toggles from the server', () => {
    renderEditor();
    const tabs = openTabs().getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['format-bytes.ts', 'README.md']);
    expect(openTabs().getByRole('tab', { name: 'README.md' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByLabelText('Code of README.md')).toHaveValue('# Format bytes');
    expect(screen.getByRole('button', { name: 'Preview' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.getByRole('button', { name: 'Explorer' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('saves the whole draft set and clears the unsaved marks', async () => {
    const { onSave } = renderEditor();
    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();

    await typeInto(screen.getByLabelText('Code of README.md'), '!');
    expect(screen.getAllByText('(unsaved)').length).toBeGreaterThan(0);
    await userEvent.click(save);

    expect(onSave).toHaveBeenCalledWith({
      revision: 1,
      files: [
        { path: 'README.md', content: '# Format bytes!' },
        { path: 'src/format-bytes.ts', content: 'export const formatBytes = 1;' },
        { path: 'src/lib/units.ts', content: 'export const units = [];' },
      ],
      folders: ['assets'],
    });
    await waitFor(() => expect(screen.queryByText('(unsaved)')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('keeps edits dirty when the save fails', async () => {
    const { onSave } = renderEditor();
    onSave.mockRejectedValueOnce(new Error('409'));
    await typeInto(screen.getByLabelText('Code of README.md'), '?');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
    expect(screen.getAllByText('(unsaved)').length).toBeGreaterThan(0);
  });

  it('handles Ctrl+S and Ctrl+P, and Ctrl+Enter runs instead of saving', async () => {
    const { onSave } = renderEditor();
    const code = screen.getByLabelText('Code of README.md');
    await typeInto(code, 'x');
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Run/ })).toBeEnabled();

    await userEvent.keyboard('{Control>}s{/Control}');
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));

    await userEvent.keyboard('{Control>}p{/Control}');
    const search = await screen.findByRole('combobox', { name: 'File name' });
    await userEvent.type(search, 'units');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['src/lib/units.ts']);
    await userEvent.keyboard('{Enter}');
    expect(await screen.findByLabelText('Code of src/lib/units.ts')).toBeInTheDocument();
  });

  it('runs the surface commands from the toolbar and jumps to a problem', async () => {
    renderEditor();
    await userEvent.click(screen.getByRole('button', { name: 'Format (Ctrl+Shift+F)' }));
    expect(surfaceCommands.format).toHaveBeenCalled();
    expect(screen.getByRole('tab', { name: 'Problems (1)' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Type error here/ }));
    expect(surfaceCommands.reveal).toHaveBeenCalledWith('src/format-bytes.ts', 3, 7);
  });

  it('downloads the active file as text', async () => {
    const createObjectURL = vi.fn(() => 'blob:file');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    renderEditor();
    await userEvent.click(screen.getByRole('button', { name: 'Download the active file' }));
    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:file');
  });

  it('resets the drafts after confirmation', async () => {
    const { onReset } = renderEditor();
    await userEvent.click(screen.getByRole('button', { name: 'Reset to the current version' }));
    await userEvent.click(screen.getByRole('button', { name: 'Reset drafts' }));
    expect(onReset).toHaveBeenCalled();
    expect(await screen.findByRole('button', { name: /^only\.ts/ })).toBeInTheDocument();
  });

  it('sends tab changes as a debounced session write', async () => {
    const { onSessionChange } = renderEditor();
    await userEvent.click(screen.getByRole('button', { name: 'Close README.md' }));
    await waitFor(() => expect(onSessionChange).toHaveBeenCalled(), { timeout: 3000 });
    expect(onSessionChange.mock.lastCall?.[0]).toMatchObject({
      openTabs: ['src/format-bytes.ts'],
      activeFilePath: 'src/format-bytes.ts',
    });
  });
});
