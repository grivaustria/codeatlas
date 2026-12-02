import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LicensePanel } from '@/pages/assets/detail/_components/license-panel';
import { licenseFixtures } from '@/test/fixtures';

// Layout only: links render as anchors; no router is mounted in this unit test.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const mit = licenseFixtures()[1];

describe('LicensePanel', () => {
  it('shows the licence, the copyright notice, what reuse requires and the full text link', () => {
    render(
      <LicensePanel
        asset={{
          license: { ...mit },
          copyrightHolder: 'Example Holder',
          copyrightYear: 2025,
        }}
      />
    );
    expect(screen.getByRole('heading', { name: 'Licence' })).toBeInTheDocument();
    expect(screen.getByText('MIT License')).toBeInTheDocument();
    expect(screen.getByText('(MIT)')).toBeInTheDocument();
    expect(screen.getByText('© 2025 Example Holder')).toBeInTheDocument();
    expect(screen.getByText(mit.requirements)).toBeInTheDocument();
    const full = screen.getByRole('link', { name: /Full licence text/ });
    expect(full).toHaveAttribute('href', mit.fullTextUrl);
    expect(full).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText(/full licence text governs/)).toBeInTheDocument();
  });

  it('says all rights reserved when no licence is confirmed, and offers no reuse terms', () => {
    render(<LicensePanel asset={{ license: null, copyrightHolder: null, copyrightYear: null }} />);
    expect(screen.getByText('No licence granted: all rights reserved.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Full licence text/ })).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Copyright and Licensing Policy' })
    ).toBeInTheDocument();
  });
});
