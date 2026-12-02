import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest } from '@/api/client';
import { AssetFormPage } from '@/pages/assets/form';
import { licenseFixtures } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));
// Layout only: the form navigates after saving; no router is mounted in this unit test.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const paged = vi.mocked(apiPaged);
const request = vi.mocked(apiRequest);

const page = <T,>(items: T[]) => ({
  items,
  page: 1,
  pageSize: 100,
  totalCount: items.length,
  totalPages: 1,
});

beforeEach(() => {
  paged.mockReset();
  request.mockReset();
  paged.mockImplementation(async (path: string) => {
    if (path === '/api/assetTypes')
      return page([
        {
          uid: 't1',
          code: 'hook',
          name: 'Custom hook',
          description: null,
          icon: null,
          sortOrder: 1,
          isActive: true,
        },
      ]);
    if (path === '/api/technologies')
      return page([
        {
          uid: 'x1',
          code: 'react',
          name: 'React',
          language: 'typescript',
          sortOrder: 1,
          isActive: true,
        },
      ]);
    if (path === '/api/licenses') return page(licenseFixtures());
    return page([]);
  });
});

describe('AssetFormPage', () => {
  it('validates before calling the API', async () => {
    renderWithQuery(<AssetFormPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Register' }));

    expect(await screen.findByText('Give the asset a name.')).toBeInTheDocument();
    expect(screen.getByText('Describe it in one sentence.')).toBeInTheDocument();
    expect(screen.getByText('Choose a type.')).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it('pre-selects the type from the library section and sends codes, not names', async () => {
    request.mockResolvedValue({
      data: { slug: 'use-debounce', uid: 'a1' },
      meta: { timestamp: '', requestId: 'r' },
    });
    renderWithQuery(<AssetFormPage typeCode="hook" />);

    await userEvent.type(await screen.findByLabelText('Name'), 'useDebounce');
    await userEvent.type(screen.getByLabelText('Summary'), 'Debounces a changing value.');
    await userEvent.selectOptions(screen.getByLabelText('Technology'), 'react');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(screen.getByLabelText('Type')).toHaveValue('hook');
    await vi.waitFor(() =>
      expect(request).toHaveBeenCalledWith('/api/assets', {
        method: 'POST',
        auth: true,
        body: {
          name: 'useDebounce',
          summary: 'Debounces a changing value.',
          typeCode: 'hook',
          technologyCode: 'react',
          categoryUid: null,
          visibility: 'Private',
          licenseCode: null,
          copyrightHolder: null,
          copyrightYear: null,
        },
      })
    );
  });

  it('refuses to make an asset Public without a licence and notice, then sends them', async () => {
    request.mockResolvedValue({
      data: { slug: 'use-debounce', uid: 'a1' },
      meta: { timestamp: '', requestId: 'r' },
    });
    renderWithQuery(<AssetFormPage typeCode="hook" />);

    await userEvent.type(await screen.findByLabelText('Name'), 'useDebounce');
    await userEvent.type(screen.getByLabelText('Summary'), 'Debounces a changing value.');
    await userEvent.selectOptions(screen.getByLabelText('Visibility'), 'Public');
    expect(screen.getByLabelText('Licence')).toHaveValue('');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(
      await screen.findByText('A Public asset needs a licence (or All rights reserved).')
    ).toBeInTheDocument();
    expect(screen.getByText('A Public asset needs a copyright holder.')).toBeInTheDocument();
    expect(screen.getByText('A Public asset needs a copyright year.')).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();

    await userEvent.selectOptions(screen.getByLabelText('Licence'), 'all-rights-reserved');
    await userEvent.type(screen.getByLabelText('Copyright holder'), '  Example Holder ');
    await userEvent.type(screen.getByLabelText('Year'), '2025');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    await vi.waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/api/assets',
        expect.objectContaining({
          body: expect.objectContaining({
            visibility: 'Public',
            licenseCode: 'all-rights-reserved',
            copyrightHolder: 'Example Holder',
            copyrightYear: 2025,
          }),
        })
      )
    );
  });

  it('rejects a copyright year in the future', async () => {
    renderWithQuery(<AssetFormPage typeCode="hook" />);
    await userEvent.type(
      await screen.findByLabelText('Year'),
      String(new Date().getFullYear() + 1)
    );
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(await screen.findByText(/Use a year from 1970 to this year/)).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });
});
