import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pager } from '@/components/shared/pager';
import { ThemeToggle } from '@/components/shared/theme-toggle';

describe('Pager', () => {
  it('moves between pages and disables the ends', async () => {
    const onPageChange = vi.fn();
    render(<Pager page={1} totalPages={3} totalCount={45} onPageChange={onPageChange} />);

    expect(screen.getByText('Page 1 of 3 (45 items)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('renders nothing for an empty list', () => {
    const { container } = render(
      <Pager page={1} totalPages={0} totalCount={0} onPageChange={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ThemeToggle', () => {
  it('switches the dark class on <html> and remembers the choice', async () => {
    render(<ThemeToggle />);
    const before = document.documentElement.classList.contains('dark');

    await userEvent.click(screen.getByRole('button', { name: /Switch to/ }));

    expect(document.documentElement.classList.contains('dark')).toBe(!before);
    expect(localStorage.getItem('codeatlas.theme')).toBe(before ? 'light' : 'dark');
  });
});
