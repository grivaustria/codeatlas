import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest } from '@/api/client';
import type { ScratchSummary } from '@/api/workspaces';
import { ScratchPage } from '@/pages/scratch';
import { ScratchWorkspacePage } from '@/pages/scratch/workspace';
import { PlainFrame } from '@/test/components/preview/plain-frame';
import { PlainSurface } from '@/test/components/workspace-editor/plain-surface';
import { assetFixture, result, workspaceFile, workspaceFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';
import { navigateSpy } from '@/test/router-mock';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const request = vi.mocked(apiRequest);
const paged = vi.mocked(apiPaged);

const project: ScratchSummary = {
  uid: 's1',
  name: 'Gradient card idea',
  template: 'react-ts',
  fileCount: 2,
  updatedAt: '2026-12-01T10:00:00Z',
  isActive: true,
};

const scratch = workspaceFixture({
  uid: 's1',
  name: 'Gradient card idea',
  kind: 'scratch',
  template: 'react-ts',
  assetUid: null,
  assetSlug: null,
  baseVersion: null,
  currentVersion: null,
  revision: 3,
  files: [workspaceFile('preview.tsx', 'export default () => null;')],
  folders: [],
});

const page = <T,>(items: T[]) => ({
  items,
  page: 1,
  pageSize: 100,
  totalCount: items.length,
  totalPages: 1,
});

beforeEach(() => {
  request.mockReset();
  paged.mockReset();
  navigateSpy.mockReset();
  paged.mockImplementation(async (path: string) =>
    path === '/api/assetTypes'
      ? page([
          {
            uid: 't1',
            code: 'component',
            name: 'Component',
            description: null,
            icon: null,
            sortOrder: 1,
            isActive: true,
          },
        ])
      : page([])
  );
  request.mockImplementation(async (path: string, options?: { method?: string }) => {
    if (path === '/api/workspaces' && !options?.method) return result([project]);
    if (path === '/api/workspaces' && options?.method === 'POST') return result(scratch);
    if (path === '/api/workspaces/s1') return result(scratch);
    if (path === '/api/workspaces/s1/archive') return result({ ...project, isActive: false });
    if (path === '/api/workspaces/s1/promote')
      return result(assetFixture({ slug: 'gradient-card' }));
    if (path === '/api/preview-dependencies') return result([]);
    if (path === '/api/workspaces/s1/session') return result(null);
    throw new Error(`Unexpected ${options?.method ?? 'GET'} ${path}`);
  });
});

const bodyOf = (path: string) =>
  request.mock.calls.find(([p, o]) => p === path && o?.method === 'POST')?.[1]?.body;

describe('ScratchPage', () => {
  it('lists scratch projects, archives one and shows archived ones on request', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ScratchPage />);
    expect(await screen.findByRole('link', { name: 'Gradient card idea' })).toBeInTheDocument();
    expect(screen.getByText('React (TypeScript)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Archive Gradient card idea' }));
    expect(request).toHaveBeenCalledWith('/api/workspaces/s1/archive', {
      method: 'POST',
      auth: true,
    });

    await user.click(screen.getByLabelText('Show archived projects'));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/api/workspaces',
        expect.objectContaining({ query: { archived: true } })
      )
    );
  });

  it('creates a project with the starter file of its template and opens it', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ScratchPage />);
    await user.click(await screen.findByRole('button', { name: /New scratch project/ }));
    await user.click(screen.getByRole('button', { name: 'Create' }));
    expect(await screen.findByText('Give it a name.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Name'), 'Sorting helper');
    await user.selectOptions(screen.getByLabelText('Template'), 'vanilla-ts');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await waitFor(() =>
      expect(bodyOf('/api/workspaces')).toEqual({
        name: 'Sorting helper',
        template: 'vanilla-ts',
        files: [{ path: 'index.ts', content: expect.stringContaining('console.log') }],
      })
    );
    expect(navigateSpy).toHaveBeenCalledWith({ to: '/scratch/$uid', params: { uid: 's1' } });
  });

  it('promotes a project with the asset fields and its saved revision, then opens the asset', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ScratchPage />);
    await user.click(
      await screen.findByRole('button', { name: 'Promote Gradient card idea to an asset' })
    );
    const name = await screen.findByLabelText('Name');
    expect(name).toHaveValue('Gradient card idea');
    await user.click(screen.getByRole('button', { name: 'Promote to asset' }));
    expect(await screen.findByText('Choose a type.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Summary'), 'A card with a gradient border.');
    await user.selectOptions(screen.getByLabelText('Type'), 'component');
    await user.click(screen.getByRole('button', { name: 'Promote to asset' }));
    await waitFor(() =>
      expect(bodyOf('/api/workspaces/s1/promote')).toEqual({
        revision: 3,
        asset: {
          name: 'Gradient card idea',
          summary: 'A card with a gradient border.',
          typeCode: 'component',
          categoryUid: null,
          technologyCode: null,
          visibility: 'Private',
          licenseCode: null,
          copyrightHolder: null,
          copyrightYear: null,
        },
      })
    );
    await waitFor(() =>
      expect(navigateSpy).toHaveBeenCalledWith({
        to: '/assets/$slug',
        params: { slug: 'gradient-card' },
      })
    );
  });
});

describe('ScratchWorkspacePage', () => {
  it('opens the editor without Reset and offers Promote', async () => {
    renderWithQuery(
      <ScratchWorkspacePage uid="s1" surface={PlainSurface} previewFrame={PlainFrame} />
    );
    expect(await screen.findByRole('heading', { name: 'Gradient card idea' })).toBeInTheDocument();
    expect((await screen.findAllByText('preview.tsx')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Reset to the current version' })).toBeNull();
    expect(screen.getByRole('button', { name: /Promote to asset/ })).toBeEnabled();
  });
});
