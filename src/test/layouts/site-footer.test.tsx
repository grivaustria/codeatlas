import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SiteFooter } from '@/layouts/site-footer';
import { LEGAL_DOCUMENTS } from '@/pages/legal/_content/legal-documents';
import { OPERATOR } from '@/pages/legal/_content/operator';

// Layout only: links render as anchors; no router is mounted in this unit test.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

describe('SiteFooter', () => {
  it('shows the copyright notice and a Legal navigation with every document', () => {
    render(<SiteFooter />);
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      new RegExp(`© \\d{4} ${OPERATOR.name}\\. All rights reserved\\.`)
    );
    const nav = screen.getByRole('navigation', { name: 'Legal' });
    expect(within(nav).getByRole('link', { name: 'Legal' })).toHaveAttribute('href', '/legal');
    LEGAL_DOCUMENTS.forEach((d) => {
      expect(within(nav).getByRole('link', { name: d.title })).toBeInTheDocument();
    });
    // A static file generated on every build, so a plain link, not a router link.
    expect(within(nav).getByRole('link', { name: 'Third-party notices' })).toHaveAttribute(
      'href',
      '/third-party-notices.txt'
    );
  });

  it('gives every footer link a visible focus ring and a 40px tap target', () => {
    render(<SiteFooter />);
    const links = within(screen.getByRole('navigation', { name: 'Legal' })).getAllByRole('link');
    links.forEach((link) => {
      expect(link).toHaveClass('min-h-10', 'focus-visible:ring-[3px]');
    });
  });
});
