import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from '@/layouts/app-shell';
import { renderWithQuery } from '@/test/render-with-query';

// Layout only: links render as anchors, the routed outlet is empty.
vi.mock('@tanstack/react-router', async () => ({
  ...(await import('@/test/router-mock')).routerMock,
  Outlet: () => null,
}));

describe('AppShell', () => {
  it('keeps the sidebar an icon rail below the md breakpoint, so content fits a phone screen', () => {
    renderWithQuery(<AppShell />);
    const sidebar = screen.getByRole('complementary', { name: 'Main navigation' });

    // Expanded (the stored default) is 240px only from md up; the collapse toggle is desktop-only.
    expect(sidebar).toHaveClass('w-14', 'md:w-60');
    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toHaveClass(
      'hidden',
      'md:inline-flex'
    );
    // Labels stay available to screen readers on the rail.
    const firstLink = within(sidebar).getAllByRole('link')[0];
    expect(firstLink.querySelector('span')).toHaveClass('sr-only', 'md:not-sr-only');
  });
});
