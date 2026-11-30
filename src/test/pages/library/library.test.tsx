import { screen } from '@testing-library/react';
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

    expect(await screen.findByText('No custom hooks yet')).toBeInTheDocument();
    const assetCall = paged.mock.calls.find(([path]) => path === '/api/assets');
    expect(assetCall?.[1]?.query).toMatchObject({ type: 'hook', page: 1, sort: '-updatedAt' });
  });

  it('hides owner controls from visitors', async () => {
    renderWithQuery(<LibraryPage section="components" search={{}} onSearchChange={vi.fn()} />);

    await screen.findByText('No components yet');
    expect(screen.queryByRole('link', { name: /New/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Visibility')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Show archived')).not.toBeInTheDocument();
  });

  it('gives the owner New, visibility and archived controls', async () => {
    useAuthStore.getState().setAccessToken('token');
    renderWithQuery(<LibraryPage section="components" search={{}} onSearchChange={vi.fn()} />);

    expect(await screen.findByRole('link', { name: /New/ })).toBeInTheDocument();
    expect(screen.getByLabelText('Visibility')).toBeInTheDocument();
    expect(screen.getByLabelText('Show archived')).toBeInTheDocument();
  });

  it('rejects an unknown section without calling the API for assets', () => {
    renderWithQuery(<LibraryPage section="nope" search={{}} onSearchChange={vi.fn()} />);

    expect(screen.getByText('This library section does not exist.')).toBeInTheDocument();
    expect(paged.mock.calls.some(([path]) => path === '/api/assets')).toBe(false);
  });
});
