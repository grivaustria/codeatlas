import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest, ApiError } from '@/api/client';
import type { ImportCandidate, ImportPreview } from '@/api/import-export';
import { ImportPage } from '@/pages/import';
import { result, licenseFixtures } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const request = vi.mocked(apiRequest);
const paged = vi.mocked(apiPaged);

const page = <T,>(items: T[]) => ({
  items,
  page: 1,
  pageSize: 100,
  totalCount: items.length,
  totalPages: 1,
});

const candidate = (overrides: Partial<ImportCandidate> = {}): ImportCandidate => {
  return {
    index: 0,
    fingerprint: 'f'.repeat(64),
    name: 'Format bytes',
    summary: 'Imported from format-bytes.ts.',
    typeCode: 'helper',
    technologyCode: 'typescript',
    categoryUid: null,
    categoryName: null,
    visibility: 'Private',
    tags: ['units'],
    suggestedSlug: 'format-bytes',
    slugTaken: false,
    files: [{ path: 'format-bytes.ts', language: 'typescript', sizeBytes: 120 }],
    docSections: [],
    exampleCount: 0,
    dependencyCount: 0,
    propertyCount: 0,
    warnings: [],
    errors: [],
    ...overrides,
  };
};

const preview: ImportPreview = {
  candidates: [
    candidate(),
    candidate({
      index: 1,
      fingerprint: '',
      name: 'Broken',
      suggestedSlug: 'broken',
      errors: ['Files[0].Path: use a relative path (no leading slash or drive letter).'],
    }),
  ],
  warnings: ['logo.png: skipped (not a source file type).'],
};

const helperType = {
  uid: 't1',
  code: 'helper',
  name: 'Helper function',
  description: null,
  icon: null,
  sortOrder: 1,
  isActive: true,
};

beforeEach(() => {
  request.mockReset();
  paged.mockReset();
  paged.mockImplementation(async (path: string) =>
    path === '/api/assetTypes'
      ? page([helperType])
      : path === '/api/licenses'
        ? page(licenseFixtures())
        : page([])
  );
  request.mockImplementation(async (path: string) => {
    if (path === '/api/imports/preview') return result(preview);
    if (path === '/api/imports')
      return result({
        assets: [{ uid: 'a9', slug: 'byte-formatter', name: 'Byte formatter', version: '1.0.0' }],
      });
    throw new Error(`Unexpected ${path}`);
  });
});

const file = new File(['export const formatBytes = 1;'], 'format-bytes.ts', {
  type: 'text/plain',
});

const previewFile = async (user: ReturnType<typeof userEvent.setup>) => {
  renderWithQuery(<ImportPage />);
  await user.upload(await screen.findByLabelText(/Choose files or drop them here/), file);
  expect(screen.getByRole('list', { name: 'Chosen files' })).toHaveTextContent('format-bytes.ts');
  await user.click(screen.getByRole('button', { name: 'Preview import' }));
};

describe('ImportPage', () => {
  it('previews the upload, lets the owner adjust a candidate, then confirms with the same files', async () => {
    const user = userEvent.setup();
    await previewFile(user);

    const previewBody = request.mock.calls.find(([path]) => path === '/api/imports/preview')![1]!
      .body as FormData;
    expect((previewBody.getAll('files')[0] as File).name).toBe('format-bytes.ts');

    const ok = await screen.findByRole('checkbox', { name: 'Import Format bytes' });
    expect(ok).toBeChecked();
    const broken = screen.getByRole('checkbox', { name: 'Import Broken' });
    expect(broken).toBeDisabled();
    expect(broken).not.toBeChecked();
    expect(screen.getByText(/use a relative path/)).toBeInTheDocument();
    expect(screen.getByText('1 skipped file')).toBeInTheDocument();

    const name = screen.getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Byte formatter');
    await user.selectOptions(screen.getByLabelText('Visibility'), 'Public');
    await user.click(screen.getByRole('button', { name: 'Import 1 asset' }));
    // Public needs an explicitly chosen licence and notice; nothing is sent until they are given.
    expect(
      await screen.findByText('A Public asset needs a licence (or All rights reserved).')
    ).toBeInTheDocument();
    expect(request).not.toHaveBeenCalledWith('/api/imports', expect.anything());
    await user.selectOptions(screen.getByLabelText('Licence'), 'mit');
    await user.type(screen.getByLabelText('Copyright holder'), 'Example Holder');
    await user.type(screen.getByLabelText('Year'), '2025');
    await user.click(screen.getByRole('button', { name: 'Import 1 asset' }));

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/api/imports',
        expect.objectContaining({ method: 'POST', auth: true })
      )
    );
    const body = request.mock.calls.find(([path]) => path === '/api/imports')![1]!.body as FormData;
    expect((body.getAll('files')[0] as File).name).toBe('format-bytes.ts');
    expect(JSON.parse(body.get('choices') as string)).toEqual({
      items: [
        {
          index: 0,
          fingerprint: 'f'.repeat(64),
          name: 'Byte formatter',
          summary: 'Imported from format-bytes.ts.',
          typeCode: 'helper',
          technologyCode: 'typescript',
          categoryUid: null,
          visibility: 'Public',
          licenseCode: 'mit',
          copyrightHolder: 'Example Holder',
          copyrightYear: 2025,
        },
      ],
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Imported 1 asset');
    expect(screen.getByRole('link', { name: 'Byte formatter' })).toBeInTheDocument();
  });

  it('validates an included candidate and disables confirm when nothing is included', async () => {
    const user = userEvent.setup();
    await previewFile(user);
    const card = (await screen.findByRole('checkbox', { name: 'Import Format bytes' })).closest(
      '[aria-labelledby]'
    ) as HTMLElement;

    await user.clear(within(card).getByLabelText('Name'));
    await user.click(screen.getByRole('button', { name: 'Import 1 asset' }));
    expect(await within(card).findByText('Give the asset a name.')).toBeInTheDocument();
    expect(request).not.toHaveBeenCalledWith('/api/imports', expect.anything());

    await user.click(within(card).getByRole('checkbox', { name: 'Import Format bytes' }));
    expect(screen.getByRole('button', { name: 'Import 0 assets' })).toBeDisabled();
  });

  it('shows the server reason when the upload is rejected', async () => {
    const user = userEvent.setup();
    request.mockRejectedValueOnce(
      new ApiError(
        400,
        'VALIDATION_ERROR',
        "The archive was rejected: the entry '../x.ts' climbs out."
      )
    );
    await previewFile(user);
    expect(await screen.findByText(/climbs out/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Preview import' })).toBeEnabled();
  });
});
