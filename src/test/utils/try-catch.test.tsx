import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client';
import { Toaster } from '@/components/ui/sonner';
import { tryCatch } from '@/utils/try-catch';

describe('tryCatch', () => {
  it('shows a success toast and runs onSuccess', async () => {
    render(<Toaster />);
    const onSuccess = vi.fn();
    const errors = await tryCatch(() => Promise.resolve(7), {
      success: 'Invoice saved.',
      error: 'Failed to save the invoice.',
      onSuccess,
    });
    expect(errors).toEqual({});
    expect(onSuccess).toHaveBeenCalledWith(7);
    expect(await screen.findByText('Invoice saved.')).toBeInTheDocument();
  });

  it('shows an error toast and returns the server field errors', async () => {
    render(<Toaster />);
    const failure = new ApiError(
      400,
      'VALIDATION_ERROR',
      'Name: Name is required. | Code: Already used.'
    );
    const errors = await tryCatch(() => Promise.reject(failure), {
      error: 'Failed to save the invoice.',
      fieldHints: { name: [/name/i], code: [/code/i] },
    });
    expect(errors).toEqual({ name: 'Name is required.', code: 'Already used.' });
    expect(await screen.findByText('Failed to save the invoice.')).toBeInTheDocument();
    expect(screen.getByText(/Some details need fixing/)).toBeInTheDocument();
  });
});
