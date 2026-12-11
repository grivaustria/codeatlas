import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest } from '@/api/client';
import { SettingsPage } from '@/pages/settings';
import { result } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));

const request = vi.mocked(apiRequest);
const entries = [
  { uid: 'p1', template: 'react-ts', packageName: 'clsx', versionRange: '^2.1.0', isActive: true },
  {
    uid: 'p2',
    template: 'react-ts',
    packageName: 'lodash',
    versionRange: '^4.0.0',
    isActive: false,
  },
  { uid: 'p3', template: 'vanilla-ts', packageName: 'zod', versionRange: '^4.0.0', isActive: true },
];

beforeEach(() => {
  request.mockReset();
  vi.mocked(apiPaged).mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 100,
    totalCount: 0,
    totalPages: 0,
  });
  request.mockImplementation(async (_path: string, options?: { method?: string }) =>
    options?.method ? result(entries[0]) : result(entries)
  );
});

const openTab = async () => {
  renderWithQuery(<SettingsPage />);
  await userEvent.click(screen.getByRole('tab', { name: 'Preview packages' }));
};

describe('Settings → Preview packages', () => {
  it('lists the allow-list per template, archived entries marked', async () => {
    await openTab();
    expect(await screen.findByRole('heading', { name: 'React (TypeScript)' })).toBeInTheDocument();
    const react = screen.getAllByRole('table')[0];
    expect(within(react).getByText('clsx')).toBeInTheDocument();
    expect(within(react).getByText('Archived')).toBeInTheDocument();
    expect(within(screen.getAllByRole('table')[1]).getByText('zod')).toBeInTheDocument();
  });

  it('validates a new entry the way the server does and saves it', async () => {
    await openTab();
    await userEvent.click(await screen.findByRole('button', { name: /Allow package/ }));
    await userEvent.type(screen.getByLabelText('npm package'), 'Bad Name');
    await userEvent.type(screen.getByLabelText('Version range'), 'not a range!');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/Enter a valid npm package name/)).toBeInTheDocument();
    expect(screen.getByText(/Use a version range/)).toBeInTheDocument();
    expect(request).not.toHaveBeenCalledWith(
      '/api/preview-dependencies',
      expect.objectContaining({ method: 'POST' })
    );

    await userEvent.clear(screen.getByLabelText('npm package'));
    await userEvent.type(screen.getByLabelText('npm package'), '@scope/charts');
    await userEvent.clear(screen.getByLabelText('Version range'));
    await userEvent.type(screen.getByLabelText('Version range'), '^1.0.0');
    await userEvent.selectOptions(screen.getByLabelText('Template'), 'vanilla-ts');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(request).toHaveBeenCalledWith('/api/preview-dependencies', {
      method: 'POST',
      body: { template: 'vanilla-ts', packageName: '@scope/charts', versionRange: '^1.0.0' },
      auth: true,
    });
  });

  it('archives and restores entries', async () => {
    await openTab();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Archive clsx (React (TypeScript))' })
    );
    expect(request).toHaveBeenCalledWith('/api/preview-dependencies/p1/archive', {
      method: 'POST',
      auth: true,
    });
    await userEvent.click(
      screen.getByRole('button', { name: 'Restore lodash (React (TypeScript))' })
    );
    expect(request).toHaveBeenCalledWith('/api/preview-dependencies/p2/restore', {
      method: 'POST',
      auth: true,
    });
  });
});
