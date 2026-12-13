import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiDownload, apiPaged, apiRequest, ApiError } from '@/api/client';
import { Toaster } from '@/components/ui/sonner';
import { AssetDetailPage } from '@/pages/assets/detail';
import { LibraryPage } from '@/pages/library';
import { useAuthStore } from '@/stores/auth-store';
import { PlainFrame } from '@/test/components/preview/plain-frame';
import { assetFixture, result, versionFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiDownload: vi.fn(),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const request = vi.mocked(apiRequest);
const paged = vi.mocked(apiPaged);
const download = vi.mocked(apiDownload);
const createObjectURL = vi.fn(() => 'blob:export');

beforeEach(() => {
  request.mockReset();
  paged.mockReset();
  download.mockReset();
  createObjectURL.mockClear();
  Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
  // jsdom cannot navigate; the download link's click is all the browser needs.
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  request.mockImplementation(async (path: string) => {
    if (path.endsWith('/view')) return result(5);
    if (path.endsWith('/versions/current')) return result(versionFixture());
    if (path === '/api/preview-dependencies') return result([]);
    return result(assetFixture());
  });
  paged.mockImplementation(async () => ({
    items: [assetFixture(), assetFixture({ uid: 'a2', slug: 'use-toggle', name: 'useToggle' })],
    page: 1,
    pageSize: 20,
    totalCount: 2,
    totalPages: 1,
  }));
  download.mockResolvedValue({ blob: new Blob(['PK']), fileName: 'format-bytes-1.0.1.zip' });
});
afterEach(() => useAuthStore.getState().setAccessToken(null));

/** Opens the asset's Download menu and picks an item. */
const downloadItem = async (user: ReturnType<typeof userEvent.setup>, item: RegExp) => {
  await user.click(await screen.findByRole('button', { name: /^Download/ }));
  await user.click(await screen.findByRole('menuitem', { name: item }));
};

describe('Export buttons', () => {
  it('lets a visitor download the current version and its docs', async () => {
    const user = userEvent.setup();
    renderWithQuery(<AssetDetailPage slug="format-bytes" previewFrame={PlainFrame} />);

    await downloadItem(user, /Source \(ZIP\)/);
    await waitFor(() =>
      expect(download).toHaveBeenCalledWith(
        '/api/assets/a1/versions/current/export',
        'format-bytes-current.zip',
        { query: { part: 'all' }, auth: true }
      )
    );
    expect(createObjectURL).toHaveBeenCalled();

    await downloadItem(user, /Documentation \(ZIP\)/);
    await waitFor(() =>
      expect(download).toHaveBeenLastCalledWith(
        '/api/assets/a1/versions/current/export',
        'format-bytes-current-docs.zip',
        { query: { part: 'docs' }, auth: true }
      )
    );
  });

  it('shows why a download failed', async () => {
    const user = userEvent.setup();
    download.mockRejectedValueOnce(new ApiError(404, 'NOT_FOUND', 'Asset was not found.'));
    renderWithQuery(
      <>
        <AssetDetailPage slug="format-bytes" previewFrame={PlainFrame} />
        <Toaster />
      </>
    );
    await downloadItem(user, /Source \(ZIP\)/);
    expect(await screen.findByText("Couldn't download the source ZIP.")).toBeInTheDocument();
    expect(screen.getByText(/We can't find that item/)).toBeInTheDocument();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('exports the assets on the library page as one collection for the owner', async () => {
    const user = userEvent.setup();
    useAuthStore.getState().setAccessToken('token');
    renderWithQuery(<LibraryPage section="utilities" search={{}} onSearchChange={vi.fn()} />);

    // Inside the DataTables table the clicks use fireEvent (see recipes §2.6a).
    await screen.findByRole('link', { name: /useToggle/ });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all rows on this page' }));
    const bar = await screen.findByRole('region', { name: 'Bulk actions' });
    await user.click(within(bar).getByRole('button', { name: 'Download ZIP' }));
    await waitFor(() =>
      expect(download).toHaveBeenCalledWith('/api/exports/assets', 'codeatlas-export.zip', {
        method: 'POST',
        body: { uids: ['a1', 'a2'] },
        auth: true,
      })
    );
  });

  it('has no collection export for visitors', async () => {
    renderWithQuery(<LibraryPage section="utilities" search={{}} onSearchChange={vi.fn()} />);
    expect(await screen.findByRole('link', { name: /useToggle/ })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Select all rows on this page' })).toBeNull();
  });
  it('downloads a TypeScript helper as an npm package', async () => {
    const user = userEvent.setup();
    renderWithQuery(<AssetDetailPage slug="format-bytes" previewFrame={PlainFrame} />);
    await downloadItem(user, /npm package/);
    await waitFor(() =>
      expect(download).toHaveBeenCalledWith(
        '/api/assets/a1/versions/current/npm-package',
        'codeatlas-format-bytes-current.tgz',
        { auth: true }
      )
    );
  });

  it('offers no npm package for a snippet', async () => {
    request.mockImplementation(async (path: string) => {
      if (path.endsWith('/view')) return result(5);
      if (path.endsWith('/versions/current')) return result(versionFixture());
      if (path === '/api/preview-dependencies') return result([]);
      return result(assetFixture({ type: { code: 'snippet', name: 'Snippet' } }));
    });
    const user = userEvent.setup();
    renderWithQuery(<AssetDetailPage slug="format-bytes" previewFrame={PlainFrame} />);
    await user.click(await screen.findByRole('button', { name: /^Download/ }));
    expect(await screen.findByRole('menuitem', { name: /Source \(ZIP\)/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /npm package/ })).toBeNull();
  });
});
