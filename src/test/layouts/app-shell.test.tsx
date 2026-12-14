import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from '@/layouts/app-shell';
import { renderWithQuery } from '@/test/render-with-query';

// Layout only: links render as anchors, the routed outlet is empty.
vi.mock('@tanstack/react-router', async () => ({
  ...(await import('@/test/router-mock')).routerMock,
  Outlet: () => null,
}));

describe('AppShell', () => {
  it('shows the sidebar from md up and a menu button with a labelled drawer below it', async () => {
    renderWithQuery(<AppShell />);
    const sidebar = screen.getByRole('complementary', { name: 'Main navigation' });

    // Phones get the full content width: the sidebar is hidden below md, the menu button above it.
    expect(sidebar).toHaveClass('hidden', 'md:flex');
    const menu = screen.getByRole('button', { name: 'Open menu' });
    expect(menu).toHaveClass('md:hidden', 'size-11');

    fireEvent.click(menu);
    const drawer = await screen.findByRole('dialog', { name: 'CodeAtlas' });
    const nav = within(drawer).getByRole('navigation', { name: 'Main navigation' });
    // Every entry is labelled and a 44px touch target; the account action sits at the foot.
    const links = within(nav).getAllByRole('link');
    expect(links[0]).toHaveTextContent('Dashboard');
    links.forEach((link) => expect(link).toHaveClass('min-h-11'));
    expect(within(drawer).getByRole('link', { name: /Sign in/ })).toBeInTheDocument();

    fireEvent.click(within(drawer).getByRole('button', { name: 'Close menu' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
