import { render, screen } from '@testing-library/react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { LicenseFields } from '@/pages/assets/form/license-fields';
import { licenseFixtures } from '@/test/fixtures';

const field = (name: string): UseFormRegisterReturn => ({
  name,
  onChange: vi.fn(),
  onBlur: vi.fn(),
  ref: vi.fn(),
});

const fields = {
  licenseCode: field('licenseCode'),
  copyrightHolder: field('copyrightHolder'),
  copyrightYear: field('copyrightYear'),
};

const describedBy = (label: string) =>
  (screen.getByLabelText(label).getAttribute('aria-describedby') ?? '').split(' ');

describe('LicenseFields', () => {
  it('says all three fields are required for Public and links that hint to each field', () => {
    render(<LicenseFields licenses={licenseFixtures()} fields={fields} />);

    expect(screen.getByText('(all three required for Public)')).toBeInTheDocument();
    expect(describedBy('Licence')).toContain('license-hint');
    expect(describedBy('Copyright holder')).toContain('license-hint');
    expect(describedBy('Year')).toEqual(
      expect.arrayContaining(['license-hint', 'copyrightYear-hint'])
    );
    expect(screen.getByText(/^Four digits, e\.g\. \d{4}\.$/)).toBeInTheDocument();
  });

  it('keeps the field errors linked alongside the hint', () => {
    render(
      <LicenseFields
        licenses={licenseFixtures()}
        fields={fields}
        errors={{ copyrightHolder: 'A Public asset needs a copyright holder.' }}
      />
    );

    expect(describedBy('Copyright holder')).toEqual(['license-hint', 'copyrightHolder-error']);
    expect(screen.getByLabelText('Copyright holder')).toHaveAttribute('aria-invalid', 'true');
  });

  it('explains why Public is unavailable when no licences are available', () => {
    render(<LicenseFields licenses={[]} fields={fields} />);

    expect(screen.getByRole('status')).toHaveTextContent('can only be saved as Private');
  });
});
