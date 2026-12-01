import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest } from '@/api/client';
import { CommandPalette } from '@/components/shared/command-palette';
import { DocumentationPage } from '@/pages/documentation';
import { assetFixture, result, versionFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';
import { navigateSpy } from '@/test/router-mock';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));
// Layout only: links render as anchors and navigation is a spy; no router is mounted here.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const paged = vi.mocked(apiPaged);
const request = vi.mocked(apiRequest);
const page = <T,>(items: T[]) => ({
  items,
  page: 1,
  pageSize: 25,
  totalCount: items.length,
  totalPages: items.length ? 1 : 0,
});

beforeEach(() => {
  paged.mockReset();
  request.mockReset();
  navigateSpy.mockReset();
});

describe('DocumentationPage', () => {
  it('lists only documented assets and shows an empty state', async () => {
    paged.mockResolvedValue(page([]));
    renderWithQuery(<DocumentationPage onSelect={vi.fn()} />);

    expect(await screen.findByText('No documentation yet')).toBeInTheDocument();
    expect(paged.mock.calls[0][1]?.query).toMatchObject({ hasDocs: true, sort: 'name' });
    expect(screen.getByText('Choose an asset to read its documentation')).toBeInTheDocument();
  });

  it('renders the selected asset docs and selects others', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    paged.mockResolvedValue(
      page([assetFixture(), assetFixture({ uid: 'a2', slug: 'other', name: 'Other helper' })])
    );
    request.mockImplementation(async (path: string) =>
      path.endsWith('/versions/current') ? result(versionFixture()) : result(assetFixture())
    );
    renderWithQuery(<DocumentationPage asset="format-bytes" onSelect={onSelect} />);

    expect(await screen.findByRole('heading', { name: 'Edge cases' })).toBeInTheDocument();
    expect(screen.getByText(/Open asset \(v1\.0\.1\)/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Other helper/ }));
    expect(onSelect).toHaveBeenCalledWith('other');
  });
});

describe('CommandPalette', () => {
  it('searches names, tags and docs through /search and opens a hit', async () => {
    const user = userEvent.setup();
    request.mockResolvedValue(
      result([
        { asset: assetFixture(), matchedIn: 'name' },
        {
          asset: assetFixture({
            uid: 'a2',
            slug: 'byte-badge',
            name: 'Byte badge',
            type: { code: 'component', name: 'Component' },
          }),
          matchedIn: 'docs',
        },
      ])
    );
    renderWithQuery(<CommandPalette />);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    await user.type(await screen.findByLabelText('Search assets and pages'), 'bytes');
    expect(await screen.findByText('Component · docs')).toBeInTheDocument();
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/api/search',
        expect.objectContaining({ query: { q: 'bytes' } })
      )
    );

    await user.click(screen.getByRole('option', { name: /Byte badge/ }));
    expect(navigateSpy).toHaveBeenCalledWith({
      to: '/assets/$slug',
      params: { slug: 'byte-badge' },
    });
  });
});
