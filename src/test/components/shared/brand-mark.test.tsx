import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandMark } from '@/components/shared/brand-mark';

describe('BrandMark', () => {
  it('is decorative by default, so the visible name next to it is announced once', () => {
    const { container } = render(<BrandMark />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '24');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('has an accessible name when it stands alone', () => {
    render(<BrandMark size={48} label="CodeAtlas" />);
    expect(screen.getByRole('img', { name: 'CodeAtlas' })).toBeInTheDocument();
  });

  it('simplifies below 40 px and shows every compartment at larger sizes', () => {
    const { container: small } = render(<BrandMark size={24} />);
    const { container: large } = render(<BrandMark size={64} />);
    const lines = (c: HTMLElement) =>
      c.querySelector('path')!.getAttribute('d')!.split('M').length - 1;
    expect(lines(small)).toBe(3);
    expect(lines(large)).toBe(8);
    expect(small.querySelector('.fill-brand')).not.toBeNull();
  });
});
