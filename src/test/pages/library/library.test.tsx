import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged } from '@/api/client';
import { LibraryPage } from '@/pages/library';
import { useAuthStore } from '@/stores/auth-store';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
}));
// Layout only: links render as anchors; no router is mounted in this unit test.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const paged = vi.mocked(apiPaged);
const empty = { items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 };

beforeEach(() => {
  paged.mockReset();
  paged.mockResolvedValue(empty);
});
afterEach(() => useAuthStore.getState().setAccessToken(null));

describe('LibraryPage', () => {
  it('asks the API for this section only and shows an empty state', async () => {
    renderWithQuery(<LibraryPage section="hooks" search={{}} onSearchChange={vi.fn()} />);

    expect(await screen.findByText(/No custom hooks yet/)).toBeInTheDocument();
    const assetCall = paged.mock.calls.find(([path]) => path === '/api/assets');
    expect(assetCall?.[1]?.query).toMatchObject({
      type: 'hook',
      page: 1,
      pageSize: 10,
      sort: '-updatedAt',
    });
    // The list renders inside the DataTable (header kept), with no separate sort/filter dropdowns.
    expect(screen.getByRole('table', { name: 'Custom Hooks' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Sort')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Category')).not.toBeInTheDocument();
  });

  it('hides owner controls from visitors', async () => {
    renderWithQuery(<LibraryPage section="components" search={{}} onSearchChange={vi.fn()} />);

    await screen.findByText(/No components yet/);
    expect(screen.queryByRole('link', { name: /New/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Filter Status/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /Select all/ })).not.toBeInTheDocument();
  });

  it('gives the owner New, a Status filter (visibility, archived) and row selection', async () => {
    useAuthStore.getState().setAccessToken('token');
    renderWithQuery(<LibraryPage section="components" search={{}} onSearchChange={vi.fn()} />);

    expect(await screen.findByRole('link', { name: /New/ })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /Filter Status/ })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Select all/ })).toBeInTheDocument();
  });

  it('maps the Status filter and header sort to the URL', async () => {
    useAuthStore.getState().setAccessToken('token');
    const onSearchChange = vi.fn();
    renderWithQuery(
      <LibraryPage section="components" search={{}} onSearchChange={onSearchChange} />
    );
    fireEvent.click(await screen.findByRole('button', { name: /Filter Status/ }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Archived' }));
    expect(onSearchChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ archived: true, visibility: undefined, page: undefined })
    );
    fireEvent.click(screen.getByRole('columnheader', { name: /Name/ }));
    await waitFor(() =>
      expect(onSearchChange).toHaveBeenLastCalledWith({ sort: 'name', page: undefined })
    );
  });

  it('rejects an unknown section without calling the API for assets', () => {
    renderWithQuery(<LibraryPage section="nope" search={{}} onSearchChange={vi.fn()} />);

    expect(screen.getByText('This library section does not exist.')).toBeInTheDocument();
    expect(paged.mock.calls.some(([path]) => path === '/api/assets')).toBe(false);
  });

  it('shows cards by default on a phone, where the table is hard to scan', async () => {
    const matchMedia = vi.fn((query: string) => ({
      matches: query.includes('max-width'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMedia);
    const onSearchChange = vi.fn();
    try {
      renderWithQuery(
        <LibraryPage section="components" search={{}} onSearchChange={onSearchChange} />
      );

      await screen.findByText(/No components yet/);
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Card view' })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      // Choosing the table on a phone is kept in the URL, since it is not the phone default.
      fireEvent.click(screen.getByRole('button', { name: 'Table view' }));
      expect(onSearchChange).toHaveBeenCalledWith({ view: 'table' });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
