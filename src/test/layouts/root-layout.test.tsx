import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RootLayout } from '@/layouts/root-layout';
import { useAuthStore } from '@/stores/auth-store';
import { renderWithQuery } from '@/test/render-with-query';

const location = { pathname: '/' };

vi.mock('@tanstack/react-router', async () => ({
  ...(await import('@/test/router-mock')).routerMock,
  Outlet: () => <p>routed page</p>,
  useRouterState: ({ select }: { select: (state: { location: typeof location }) => string }) =>
    select({ location }),
}));

afterEach(() => {
  useAuthStore.getState().setAccessToken(null);
  location.pathname = '/';
});

const sidebar = () => screen.queryByRole('complementary', { name: 'Main navigation' });

describe('RootLayout', () => {
  it('gives visitors at / the page alone, without the app sidebar', () => {
    renderWithQuery(<RootLayout />);
    expect(screen.getByText('routed page')).toBeInTheDocument();
    expect(sidebar()).not.toBeInTheDocument();
  });

  it('keeps the app shell for visitors anywhere else', () => {
    location.pathname = '/library/components';
    renderWithQuery(<RootLayout />);
    expect(sidebar()).toBeInTheDocument();
  });

  it('keeps the app shell at / for the signed-in owner', () => {
    useAuthStore.getState().setAccessToken('token');
    renderWithQuery(<RootLayout />);
    expect(sidebar()).toBeInTheDocument();
  });
});
