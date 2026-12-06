import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, ApiError } from '@/api/client';
import { DashboardPage } from '@/pages/dashboard';
import { useAuthStore } from '@/stores/auth-store';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiRequest: vi.fn(),
}));
// Layout only: links render as anchors; no router is mounted in this unit test.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const request = vi.mocked(apiRequest);

const summary = {
  totalAssets: 3,
  byType: [
    { code: 'component', name: 'Component', count: 2 },
    { code: 'helper', name: 'Helper function', count: 1 },
  ],
  byTechnology: [{ code: 'react', name: 'React', count: 2 }],
  recentlyAdded: [
    {
      uid: 'u1',
      slug: 'data-table',
      name: 'Data table',
      summary: 'Server-paged table',
      visibility: 'Public',
      type: { code: 'component', name: 'Component' },
      category: null,
      technology: { code: 'react', name: 'React' },
      createdAt: '2026-11-30T00:00:00Z',
      updatedAt: null,
      isActive: true,
      tags: [],
      currentVersion: '1.0.0',
      viewCount: 0,
      isFavorite: false,
    },
  ],
  recentlyModified: [],
  favorites: [],
  frequentlyAccessed: [],
};

beforeEach(() => {
  request.mockReset();
});
afterEach(() => useAuthStore.getState().setAccessToken(null));

describe('DashboardPage', () => {
  it('shows totals, recent assets and empty sections', async () => {
    request.mockResolvedValue({ data: summary, meta: { timestamp: '', requestId: 'r' } });
    renderWithQuery(<DashboardPage />);

    expect(await screen.findByText('All assets')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Component\s*2/ })).toHaveAttribute(
      'href',
      '/library/components'
    );
    expect(screen.getByRole('link', { name: 'Data table' })).toBeInTheDocument();
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Register asset/ })).not.toBeInTheDocument();
  });

  it('shows frequently accessed assets to everyone and favorites only to the owner', async () => {
    const frequent = { ...summary, frequentlyAccessed: summary.recentlyAdded };
    request.mockResolvedValue({ data: frequent, meta: { timestamp: '', requestId: 'r' } });
    const { unmount } = renderWithQuery(<DashboardPage />);
    expect(await screen.findByRole('heading', { name: 'Frequently accessed' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Data table' })).toHaveLength(2);
    expect(screen.queryByRole('heading', { name: 'Favorites' })).not.toBeInTheDocument();
    unmount();

    useAuthStore.getState().setAccessToken('token');
    renderWithQuery(<DashboardPage />);
    expect(await screen.findByRole('heading', { name: 'Favorites' })).toBeInTheDocument();
    expect(screen.getByText('Star an asset on its page to keep it here.')).toBeInTheDocument();
  });

  it('offers registration to the signed-in owner', async () => {
    useAuthStore.getState().setAccessToken('token');
    request.mockResolvedValue({ data: summary, meta: { timestamp: '', requestId: 'r' } });
    renderWithQuery(<DashboardPage />);

    expect(await screen.findByRole('link', { name: /Register asset/ })).toHaveAttribute(
      'href',
      '/assets/new'
    );
  });

  it('shows a friendly error with retry', async () => {
    request.mockRejectedValue(new ApiError(500, 'SYSTEM_ERROR', 'boom'));
    renderWithQuery(<DashboardPage />);

    expect(await screen.findByText('The server had a problem')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
