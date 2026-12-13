import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest } from '@/api/client';
import { ApiError } from '@/api/client';
import { AssetDetailPage } from '@/pages/assets/detail';
import { useAuthStore } from '@/stores/auth-store';
import { PlainFrame } from '@/test/components/preview/plain-frame';
import { assetFixture, result, versionFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));
// Layout only: links render as anchors and navigation is a spy; no router is mounted here.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const paged = vi.mocked(apiPaged);
const request = vi.mocked(apiRequest);

const mockApi = (asset = assetFixture(), version = versionFixture()) => {
  request.mockImplementation(async (path: string) => {
    if (path.endsWith('/view')) return result(asset.viewCount + 1);
    if (path.endsWith('/versions/current')) return result(version);
    if (path === '/api/preview-dependencies') return result([]);
    return result(asset);
  });
  paged.mockResolvedValue({
    items: [
      {
        version: '1.0.1',
        changeDescription: 'Add the helper',
        createdAt: '2026-11-30T00:00:00Z',
        fileCount: 2,
        isCurrent: true,
      },
      {
        version: '1.0.0',
        changeDescription: 'Registered',
        createdAt: '2026-11-29T00:00:00Z',
        fileCount: 0,
        isCurrent: false,
      },
    ],
    page: 1,
    pageSize: 20,
    totalCount: 2,
    totalPages: 1,
  });
};

beforeEach(() => {
  request.mockReset();
  paged.mockReset();
});
afterEach(() => useAuthStore.getState().setAccessToken(null));

describe('AssetDetailPage', () => {
  it('shows the overview with the overview doc and counts the visit once', async () => {
    mockApi();
    renderWithQuery(<AssetDetailPage slug="format-bytes" />);

    expect(await screen.findByRole('heading', { name: 'Format bytes' })).toBeInTheDocument();
    expect(await screen.findByText('1024')).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: 'Tags' })).getByText('Numbers')
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(request.mock.calls.filter(([p]) => p === '/api/assets/a1/view')).toHaveLength(1)
    );
  });

  it('hides owner controls from visitors and shows them to the owner', async () => {
    mockApi();
    const { unmount } = renderWithQuery(<AssetDetailPage slug="format-bytes" />);
    await screen.findByRole('heading', { name: 'Format bytes' });
    expect(screen.queryByRole('button', { name: /favorites/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'More actions' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Open in editor/ })).not.toBeInTheDocument();
    unmount();

    useAuthStore.getState().setAccessToken('token');
    renderWithQuery(<AssetDetailPage slug="format-bytes" />);
    expect(await screen.findByRole('button', { name: /Add to favorites/ })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    // The router mock's Link drops the menu item role, so find the menu link by its text.
    expect((await screen.findByText(/Edit details/)).closest('a')).toHaveAttribute(
      'href',
      '/assets/$slug/edit'
    );
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('link', { name: /Open in editor/ })).toHaveAttribute(
      'href',
      '/assets/$slug/workspace'
    );
  });

  it('shows source files without tests, and tests on their own tab', async () => {
    mockApi();
    const { unmount } = renderWithQuery(<AssetDetailPage slug="format-bytes" tab="source" />);
    expect(
      await screen.findByRole('button', { name: 'Copy src/format-bytes.ts' })
    ).toBeInTheDocument();
    expect(screen.queryByText('src/format-bytes.test.ts')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Tests' })).toBeInTheDocument();
    unmount();

    renderWithQuery(<AssetDetailPage slug="format-bytes" tab="tests" />);
    expect(
      await screen.findByRole('button', { name: 'Copy src/format-bytes.test.ts' })
    ).toBeInTheDocument();
  });

  it('renders documentation sections, examples and dependencies', async () => {
    mockApi();
    const { unmount } = renderWithQuery(<AssetDetailPage slug="format-bytes" tab="docs" />);
    expect(await screen.findByRole('heading', { name: 'Edge cases' })).toBeInTheDocument();
    expect(screen.getByText('Negative numbers throw.')).toBeInTheDocument();
    unmount();

    const examples = renderWithQuery(<AssetDetailPage slug="format-bytes" tab="examples" />);
    expect(await screen.findByRole('heading', { name: 'Kilobytes' })).toBeInTheDocument();
    expect(screen.getByText('Expected output')).toBeInTheDocument();
    examples.unmount();

    renderWithQuery(<AssetDetailPage slug="format-bytes" tab="dependencies" />);
    expect(await screen.findByText('clsx')).toBeInTheDocument();
    expect(screen.getByText('^2.1.0')).toBeInTheDocument();
  });

  it('lists the version history', async () => {
    mockApi();
    renderWithQuery(<AssetDetailPage slug="format-bytes" tab="history" />);
    expect(await screen.findByText('1.0.0')).toBeInTheDocument();
    expect(screen.getByText('Current')).toBeInTheDocument();
    expect(screen.getByText('Registered')).toBeInTheDocument();
  });

  it('shows an empty state for assets without versions and an error state on failure', async () => {
    mockApi(assetFixture({ currentVersion: null }));
    const { unmount } = renderWithQuery(<AssetDetailPage slug="format-bytes" tab="source" />);
    expect(await screen.findByText('No versions yet')).toBeInTheDocument();
    unmount();

    request.mockImplementation(async (path: string) => {
      if (path.endsWith('/versions/current')) throw new ApiError(500, 'SYSTEM_ERROR', 'boom');
      if (path.endsWith('/view')) return result(1);
      return result(assetFixture());
    });
    renderWithQuery(<AssetDetailPage slug="format-bytes" tab="source" />);
    expect(await screen.findByRole('button', { name: /retry|try again/i })).toBeInTheDocument();
  });

  it('previews the current version for a visitor in the separate frame', async () => {
    mockApi(
      assetFixture(),
      versionFixture({
        files: [
          {
            path: 'preview.tsx',
            language: 'typescript',
            content: 'export default () => null;',
            sizeBytes: 26,
            sha256: 'c'.repeat(64),
          },
        ],
      })
    );
    renderWithQuery(
      <AssetDetailPage slug="format-bytes" tab="preview" previewFrame={PlainFrame} />
    );
    const frame = await screen.findByRole('region', { name: 'Preview frame' });
    expect(within(frame).getByText('entry: /__codeatlas/index.tsx')).toBeInTheDocument();
    expect(await screen.findByText('Preview: Ready')).toBeInTheDocument();
    expect(screen.getByText('rendered run 0')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Run again/ }));
    expect(within(frame).getByText('run: 1')).toBeInTheDocument();
    expect(request).toHaveBeenCalledWith(
      '/api/preview-dependencies',
      expect.objectContaining({ query: { template: 'react-ts' } })
    );
  });

  const configurable = versionFixture({
    files: [
      {
        path: 'preview.tsx',
        language: 'typescript',
        content: 'export default (p: { size: string }) => p.size;',
        sizeBytes: 47,
        sha256: 'd'.repeat(64),
      },
    ],
    properties: [
      {
        name: 'size',
        label: 'Size',
        kind: 'select',
        schema: { options: ['sm', 'lg'] },
        defaultValue: 'sm',
        isRequired: true,
      },
    ],
  });

  it('re-renders the preview when a control changes (Phase 5 exit criterion)', async () => {
    mockApi(assetFixture(), configurable);
    renderWithQuery(
      <AssetDetailPage slug="format-bytes" tab="preview" previewFrame={PlainFrame} />
    );
    const props = await screen.findByLabelText('Preview props');
    await waitFor(() => expect(props).toHaveTextContent('{"size":"sm"}'));

    await userEvent.selectOptions(screen.getByLabelText('Size'), 'lg');
    await waitFor(() =>
      expect(screen.getByLabelText('Preview props')).toHaveTextContent('{"size":"lg"}')
    );
    expect(screen.getByRole('button', { name: /Copy JSX/ })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Mobile' }));
    expect(screen.getByTestId('preview-viewport')).toHaveStyle({ width: '375px' });
  });

  it('lists the properties on the Configuration tab, or explains there are none', async () => {
    mockApi(assetFixture(), configurable);
    const { unmount } = renderWithQuery(
      <AssetDetailPage slug="format-bytes" tab="configuration" />
    );
    const table = await screen.findByRole('table');
    expect(within(table).getByText('size')).toBeInTheDocument();
    expect(within(table).getByText('Select')).toBeInTheDocument();
    expect(within(table).getByText('options: sm, lg')).toBeInTheDocument();
    unmount();

    mockApi();
    renderWithQuery(<AssetDetailPage slug="format-bytes" tab="configuration" />);
    expect(await screen.findByText('No configurable properties')).toBeInTheDocument();
  });
});
