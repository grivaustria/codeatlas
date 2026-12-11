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

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiRequest: vi.fn(),
}));

const allowList = [
  { uid: 'p1', template: 'react-ts', packageName: 'clsx', versionRange: '^2.1.0', isActive: true },
  {
    uid: 'p2',
    template: 'react-ts',
    packageName: 'lodash',
    versionRange: '^4.0.0',
    isActive: false,
  },
];

beforeEach(() => {
  vi.mocked(apiRequest).mockReset();
  vi.mocked(apiRequest).mockResolvedValue(result(allowList));
});

const previewWorkspace = (overrides: Partial<Workspace> = {}) =>
  workspaceFixture({
    files: [workspaceFile('preview.tsx', "import clsx from 'clsx';\nexport default () => null;")],
    folders: [],
    session: {
      openTabs: ['preview.tsx'],
      activeFilePath: 'preview.tsx',
      layout: null,
      lastOpenedAt: '2026-12-01T00:00:00Z',
    },
    ...overrides,
  });

const renderEditor = (workspace: Workspace = previewWorkspace()) => {
  const onTemplateChange = vi.fn(async () => undefined);
  renderWithQuery(
    <WorkspaceEditor
      workspace={workspace}
      onSave={vi.fn(async () => workspace)}
      onSessionChange={vi.fn()}
      onReset={vi.fn(async () => workspace)}
      onTemplateChange={onTemplateChange}
      surface={PlainSurface}
      previewFrame={PlainFrame}
    />
  );
  return { onTemplateChange };
};

/** jsdom: focus directly, the panel library cancels pointerdown on zero-size boxes (see editor test). */
const typeInto = async (element: HTMLElement, text: string) => {
  element.focus();
  if (element instanceof HTMLTextAreaElement)
    element.setSelectionRange(element.value.length, element.value.length);
  await userEvent.type(element, text, { skipClick: true });
};

const frame = () => within(screen.getByRole('region', { name: 'Preview frame' }));
/** The frame mounts once the allow-list has loaded. */
const frameShown = () => screen.findByRole('region', { name: 'Preview frame' });

describe('WorkspaceEditor preview', () => {
  it('previews the React entry with allowed packages only', async () => {
    renderEditor();
    await frameShown();
    expect(frame().getByText('entry: /__codeatlas/index.tsx')).toBeInTheDocument();
    expect(frame().getByText('dependencies: clsx, react, react-dom')).toBeInTheDocument();
    expect(frame().getByLabelText('Preview files')).toHaveTextContent('/__codeatlas/index.tsx');
  });

  it('updates the preview on edit (auto refresh)', async () => {
    renderEditor();
    await frameShown();
    await typeInto(screen.getByLabelText('Code of preview.tsx'), '\n// edited');
    expect(frame().getByLabelText('Preview source')).toHaveTextContent('// edited');
  });

  it('only updates on Run when auto refresh is off, and Ctrl+Enter runs', async () => {
    renderEditor(previewWorkspace({ settings: { autoRefresh: false } }));
    await frameShown();
    expect(frame().getByText('run: 0')).toBeInTheDocument();
    const code = screen.getByLabelText('Code of preview.tsx');
    await typeInto(code, '\n// later');
    expect(frame().getByLabelText('Preview source')).not.toHaveTextContent('// later');

    await userEvent.click(screen.getByRole('button', { name: /Run/ }));
    expect(frame().getByText('run: 1')).toBeInTheDocument();
    expect(frame().getByLabelText('Preview source')).toHaveTextContent('// later');

    code.focus();
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    expect(frame().getByText('run: 2')).toBeInTheDocument();
  });

  it('shows console output, status and compile errors in the bottom panel', async () => {
    renderEditor();
    await frameShown();
    expect(await screen.findByText('Preview: ready')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /Console/ }));
    expect(screen.getByText('rendered run 0')).toBeInTheDocument();

    await typeInto(screen.getByLabelText('Code of preview.tsx'), '\nBROKEN');
    expect(await screen.findByText('Preview: error')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /Problems/ }));
    expect(screen.getByText('Unexpected token')).toBeInTheDocument();
  });

  it('reports imports that are not on the allow-list (archived counts as not listed)', async () => {
    renderEditor(
      previewWorkspace({
        files: [
          workspaceFile('preview.tsx', "import _ from 'lodash';\nexport default () => null;"),
        ],
      })
    );
    expect(
      await screen.findByText(/Not on the preview allow-list, so not loaded: lodash/)
    ).toBeInTheDocument();
    expect(screen.getByText(/'lodash' is not on the preview allow-list/)).toBeInTheDocument();
    expect(frame().getByText('dependencies: react, react-dom')).toBeInTheDocument();
  });

  it('offers a starter file when there is no entry', async () => {
    renderEditor(previewWorkspace({ files: [workspaceFile('src/button.tsx', 'export {}')] }));
    await userEvent.click(await screen.findByRole('button', { name: 'Create preview.tsx' }));
    await frameShown();
    expect(frame().getByText('entry: /__codeatlas/index.tsx')).toBeInTheDocument();
    expect(screen.getByLabelText('Code of preview.tsx')).toBeInTheDocument();
  });

  it('saves the chosen template', async () => {
    const { onTemplateChange } = renderEditor();
    await userEvent.selectOptions(screen.getByLabelText('Preview template'), 'static');
    expect(onTemplateChange).toHaveBeenCalledWith('static');
    expect(await screen.findByText(/Add an index.html at the root/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Preview template')).toHaveValue('static'));
  });
});
