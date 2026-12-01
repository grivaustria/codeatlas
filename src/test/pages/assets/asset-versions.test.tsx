import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest } from '@/api/client';
import type { VersionSummary } from '@/api/versions';
import { AssetDetailPage } from '@/pages/assets/detail';
import { AssetVersionPage } from '@/pages/assets/version';
import { useAuthStore } from '@/stores/auth-store';
import { assetFixture, result, versionFixture } from '@/test/fixtures';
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

const history: VersionSummary[] = [
  {
    version: '1.1.0',
    changeDescription: 'Back to the helper',
    createdAt: '2026-12-01T10:00:00Z',
    fileCount: 2,
    isCurrent: true,
    restoredFrom: '1.0.0',
  },
  {
    version: '1.0.1',
    changeDescription: 'Add the helper',
    createdAt: '2026-11-30T00:00:00Z',
    fileCount: 2,
    isCurrent: false,
    restoredFrom: null,
  },
];

const old = versionFixture({ version: '1.0.1', isCurrent: false });

beforeEach(() => {
  request.mockReset();
  paged.mockReset();
  navigateSpy.mockReset();
  paged.mockResolvedValue({ items: history, page: 1, pageSize: 20, totalCount: 2, totalPages: 1 });
  request.mockImplementation(async (path: string, options?: { method?: string }) => {
    if (path.endsWith('/view')) return result(4);
    if (path.endsWith('/versions/1.0.1/restore'))
      return result(versionFixture({ version: '1.2.0', restoredFrom: '1.0.1' }));
    if (path.endsWith('/versions/1.0.1')) return result(old);
    if (path.endsWith('/versions/current')) return result(versionFixture({ version: '1.1.0' }));
    if (options?.method) throw new Error(`Unexpected ${options.method} ${path}`);
    return result(assetFixture({ currentVersion: '1.1.0' }));
  });
});
afterEach(() => useAuthStore.getState().setAccessToken(null));

describe('Version history', () => {
  it('shows restored versions and offers Restore to the owner for older versions only', async () => {
    useAuthStore.getState().setAccessToken('token');
    renderWithQuery(<AssetDetailPage slug="format-bytes" tab="history" />);
    expect(await screen.findByText('Restored from 1.0.0')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View version 1.1.0' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Restore version 1.1.0' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Restore version 1.0.1' })).toBeInTheDocument();
  });

  it('hides Restore from visitors', async () => {
    renderWithQuery(<AssetDetailPage slug="format-bytes" tab="history" />);
    expect(await screen.findByRole('link', { name: 'View version 1.0.1' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Restore version/ })).toBeNull();
  });

  it('restores a version as the next one after asking for a description, then opens the history', async () => {
    const user = userEvent.setup();
    useAuthStore.getState().setAccessToken('token');
    renderWithQuery(<AssetDetailPage slug="format-bytes" tab="history" />);
    await user.click(await screen.findByRole('button', { name: 'Restore version 1.0.1' }));

    const dialog = await screen.findByRole('dialog', { name: 'Restore version 1.0.1' });
    expect(within(dialog).getByTestId('next-version')).toHaveTextContent('1.1.1');
    await user.click(within(dialog).getByRole('radio', { name: /Minor/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Restore' }));
    expect(await within(dialog).findByText('Describe what changed.')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('What changed?'), 'The new layout broke lists');
    await user.click(within(dialog).getByRole('button', { name: 'Restore' }));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith('/api/assets/a1/versions/1.0.1/restore', {
        method: 'POST',
        body: { bump: 'minor', changeDescription: 'The new layout broke lists' },
        auth: true,
      })
    );
    await waitFor(() =>
      expect(navigateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ search: { tab: 'history' } })
      )
    );
  });
});

describe('AssetVersionPage', () => {
  it('shows an older version read-only with its files and documentation', async () => {
    const user = userEvent.setup();
    useAuthStore.getState().setAccessToken('token');
    renderWithQuery(<AssetVersionPage slug="format-bytes" version="1.0.1" />);
    expect(await screen.findByRole('heading', { name: /1\.0\.1/ })).toBeInTheDocument();
    expect(screen.getByText('Add the helper')).toBeInTheDocument();
    expect(screen.getAllByText('src/format-bytes.ts').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Restore version 1.0.1' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Documentation' }));
    expect(await screen.findByText('Negative numbers throw.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Edit/ })).toBeNull();
  });

  it('has no Restore for visitors', async () => {
    renderWithQuery(<AssetVersionPage slug="format-bytes" version="1.0.1" />);
    expect(await screen.findByRole('heading', { name: /1\.0\.1/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Restore/ })).toBeNull();
  });
});
