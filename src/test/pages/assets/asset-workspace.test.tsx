import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest } from '@/api/client';
import type { Workspace } from '@/api/workspaces';
import { AssetWorkspacePage } from '@/pages/assets/workspace';
import { PlainFrame } from '@/test/components/preview/plain-frame';
import { PlainSurface } from '@/test/components/workspace-editor/plain-surface';
import { assetFixture, result, workspaceFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiRequest: vi.fn(),
}));
// Layout only: links render as anchors; no router is mounted here.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const request = vi.mocked(apiRequest);

const restored = workspaceFixture({
  session: {
    openTabs: ['src/lib/units.ts', 'README.md'],
    activeFilePath: 'src/lib/units.ts',
    layout: { columns: { explorer: 0, editor: 70, preview: 30 }, rows: { main: 80, bottom: 20 } },
    lastOpenedAt: '2026-12-01T00:00:00Z',
  },
});

const mockApi = (workspace: Workspace = restored, onSave?: () => Promise<unknown>) => {
  request.mockImplementation(async (path: string, options?: { method?: string }) => {
    if (path === '/api/assets/a1/workspace') return result(workspace);
    if (path === '/api/workspaces/w1/files' && onSave) return onSave() as never;
    if (path === '/api/workspaces/w1/files') return result({ ...workspace, revision: 2 });
    if (path === '/api/workspaces/w1/session') return result(workspace.session);
    if (path === '/api/preview-dependencies') return result([]);
    if (options?.method) throw new Error(`Unexpected ${options.method} ${path}`);
    return result(assetFixture());
  });
};

const renderPage = () =>
  renderWithQuery(
    <AssetWorkspacePage slug="format-bytes" surface={PlainSurface} previewFrame={PlainFrame} />
  );

/** jsdom: the panel library cancels pointerdown on zero-size boxes, so focus directly (see editor test). */
const typeInto = async (element: HTMLTextAreaElement, text: string) => {
  element.focus();
  element.setSelectionRange(element.value.length, element.value.length);
  await userEvent.type(element, text, { skipClick: true });
};

beforeEach(() => {
  request.mockReset();
});

describe('AssetWorkspacePage', () => {
  it('shows loading, then restores tabs, the active file and the layout from the server', async () => {
    mockApi();
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Loading');

    expect(await screen.findByLabelText('Code of src/lib/units.ts')).toHaveValue(
      'export const units = [];'
    );
    expect(
      within(screen.getByRole('tablist', { name: 'Open files' }))
        .getAllByRole('tab')
        .map((t) => t.textContent)
    ).toEqual(['units.ts', 'README.md']);
    expect(screen.getByRole('button', { name: 'Explorer' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(request).toHaveBeenCalledWith(
      '/api/assets/a1/workspace',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('shows an error with retry when the workspace cannot open', async () => {
    request.mockImplementation(async (path: string) => {
      if (path === '/api/assets/a1/workspace') throw new ApiError(500, 'SERVER_ERROR', 'Broken');
      return result(assetFixture());
    });
    renderPage();
    expect(await screen.findByRole('button', { name: /Try again|Retry/ })).toBeInTheDocument();
  });

  it('offers Reset when a newer version exists', async () => {
    mockApi(workspaceFixture({ baseVersion: '1.0.0', currentVersion: '1.1.0' }));
    renderPage();
    expect(await screen.findByText(/Version 1.1.0 is newer than these drafts/)).toBeInTheDocument();
  });

  it('explains a save conflict and offers to reload the drafts', async () => {
    mockApi(restored, () => Promise.reject(new ApiError(409, 'CONFLICT', 'Saved elsewhere.')));
    renderPage();
    await typeInto(await screen.findByLabelText('Code of src/lib/units.ts'), ' // edit');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(
      await screen.findByText(/saved somewhere else after you opened them/)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload drafts' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
  });
});
