import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, ApiError } from '@/api/client';
import { LoginPage } from '@/pages/auth/login';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiRequest: vi.fn(),
}));
// Layout only: the page navigates after sign-in; no router is mounted in this unit test.
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }));

const request = vi.mocked(apiRequest);

const renderLogin = () => {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <LoginPage />
    </QueryClientProvider>
  );
};

beforeEach(() => {
  request.mockReset();
});

describe('LoginPage', () => {
  it('validates before calling the API', async () => {
    renderLogin();

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your user name.')).toBeInTheDocument();
    expect(screen.getByText('Passwords are at least 12 characters.')).toBeInTheDocument();
    expect(screen.getByLabelText('User name')).toHaveAttribute('aria-invalid', 'true');
    expect(request).not.toHaveBeenCalled();
  });

  it('shows a friendly message when the password is wrong', async () => {
    request.mockRejectedValue(
      new ApiError(401, 'UNAUTHORIZED', 'The user name or password is incorrect.')
    );
    renderLogin();

    await userEvent.type(screen.getByLabelText('User name'), 'owner');
    await userEvent.type(screen.getByLabelText('Password'), 'not-the-password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The user name or password is incorrect.'
    );
    expect(request).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      body: { userName: 'owner', password: 'not-the-password' },
    });
  });
});
