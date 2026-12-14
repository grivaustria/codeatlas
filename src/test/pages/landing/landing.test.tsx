import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, ApiError } from '@/api/client';
import { LandingPage } from '@/pages/landing';
import { assetFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
}));
// Layout only: links render as anchors; no router is mounted in this unit test.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const paged = vi.mocked(apiPaged);
const page = (items: ReturnType<typeof assetFixture>[]) => ({
  items,
  page: 1,
  pageSize: 6,
  totalCount: items.length,
  totalPages: 1,
});

beforeEach(() => {
  paged.mockReset();
});

describe('LandingPage', () => {
  it('lists the newest Public assets, asking the API for Public ones only', async () => {
    paged.mockResolvedValue(page([assetFixture({ name: 'formatBytes', visibility: 'Public' })]));
    renderWithQuery(<LandingPage />);

    const library = screen.getByRole('region', { name: 'The newest Public assets' });
    expect(await within(library).findByRole('link', { name: 'formatBytes' })).toHaveAttribute(
      'href',
      '/assets/$slug'
    );
    expect(paged).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        query: expect.objectContaining({ visibility: 'Public', pageSize: 6, sort: '-updatedAt' }),
      })
    );
  });

  it('filters by type through the API', async () => {
    paged.mockResolvedValue(page([]));
    renderWithQuery(<LandingPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Custom Hooks' }));
    expect(screen.getByRole('button', { name: 'Custom Hooks' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(paged).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ query: expect.objectContaining({ type: 'hook' }) })
    );
  });

  it('says so when nothing is Public yet', async () => {
    paged.mockResolvedValue(page([]));
    renderWithQuery(<LandingPage />);
    expect(await screen.findByText('No Public assets here yet')).toBeInTheDocument();
  });

  it('shows an error with a retry when the list fails', async () => {
    paged.mockRejectedValue(new ApiError(500, 'Server', 'Boom'));
    renderWithQuery(<LandingPage />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });

  it('offers visitors the library, never sign-up actions, and keeps owner sign-in quiet', () => {
    paged.mockResolvedValue(page([]));
    renderWithQuery(<LandingPage />);

    expect(screen.getAllByRole('link', { name: /Explore the library/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /Register/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Owner sign-in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('navigation', { name: 'Parts of CodeAtlas' })).toBeInTheDocument();
  });

  it('rewrites the sample preview file when a prop changes', async () => {
    paged.mockResolvedValue(page([]));
    renderWithQuery(<LandingPage />);

    await userEvent.click(screen.getByRole('button', { name: 'ghost' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Disabled' }));
    const code = screen.getByRole('button', { name: 'Copy preview.tsx' }).closest('figure');
    expect(code).toHaveTextContent('variant="ghost" size="md" disabled');
  });

  it('creates a new sample version without changing the old one', async () => {
    paged.mockResolvedValue(page([]));
    renderWithQuery(<LandingPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Create version' }));
    expect(
      await screen.findByText('Version 2.1.0 created. 2.0.0 stays as it was.')
    ).toBeInTheDocument();
  });
});
