import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest } from '@/api/client';
import type { VersionDiffEntry } from '@/api/versions';
import type { DiffViewProps } from '@/components/version-diff/diff-view-types';
import { AssetComparePage } from '@/pages/assets/compare';
import { assetFixture, result } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const request = vi.mocked(apiRequest);

/** Stands in for Monaco's DiffEditor (needs a browser): shows both sides as text. */
const PlainDiff = ({ path, original, modified, inline }: DiffViewProps) => {
  return (
    <div role="region" aria-label={`Plain diff of ${path}`}>
      <pre aria-label="Before">{original}</pre>
      <pre aria-label="After">{modified}</pre>
      <p>{inline ? 'inline' : 'side by side'}</p>
    </div>
  );
};

const entries: VersionDiffEntry[] = [
  { path: 'a.ts', kind: 'file', status: 'modified', fromText: 'one', toText: 'two' },
  { path: 'b.ts', kind: 'file', status: 'removed', fromText: 'bee', toText: null },
  { path: 'c.ts', kind: 'file', status: 'unchanged', fromText: 'sea', toText: 'sea' },
  { path: 'docs/overview.md', kind: 'doc', status: 'added', fromText: null, toText: '# Hi' },
];

beforeEach(() => {
  request.mockReset();
  vi.mocked(apiPaged).mockResolvedValue({
    items: [
      {
        version: '1.0.2',
        changeDescription: 'Second',
        createdAt: '2026-12-01T00:00:00Z',
        fileCount: 2,
        isCurrent: true,
        restoredFrom: null,
      },
      {
        version: '1.0.1',
        changeDescription: 'First',
        createdAt: '2026-11-30T00:00:00Z',
        fileCount: 2,
        isCurrent: false,
        restoredFrom: null,
      },
    ],
    page: 1,
    pageSize: 100,
    totalCount: 2,
    totalPages: 1,
  });
  request.mockImplementation(async (path: string) =>
    path.endsWith('/versions/compare') ? result(entries) : result(assetFixture())
  );
});

const renderPage = (pair: { from?: string; to?: string } = {}) => {
  const onChange = vi.fn();
  renderWithQuery(
    <AssetComparePage slug="format-bytes" {...pair} onChange={onChange} diffView={PlainDiff} />
  );
  return { onChange };
};

describe('AssetComparePage', () => {
  it('compares the previous version with the current one by default and shows the first change', async () => {
    renderPage();
    const list = await screen.findByRole('list', { name: 'Changed entries' });
    expect(request).toHaveBeenCalledWith(
      '/api/assets/a1/versions/compare',
      expect.objectContaining({ query: { from: '1.0.1', to: 'current' } })
    );
    expect(
      within(list)
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual(['a.tsModified', 'b.tsRemoved', 'docs/overview.mdAdded']);
    const diff = screen.getByRole('region', { name: 'Plain diff of a.ts' });
    expect(within(diff).getByLabelText('Before')).toHaveTextContent('one');
    expect(within(diff).getByLabelText('After')).toHaveTextContent('two');
  });

  it('shows a picked entry, unchanged entries on request and the inline layout', async () => {
    const user = userEvent.setup();
    renderPage({ from: '1.0.1', to: '1.0.2' });
    await user.click(await screen.findByRole('button', { name: /b\.ts/ }));
    const removed = screen.getByRole('region', { name: 'Plain diff of b.ts' });
    expect(within(removed).getByLabelText('After')).toBeEmptyDOMElement();

    expect(screen.queryByRole('button', { name: /c\.ts/ })).toBeNull();
    await user.click(screen.getByLabelText('Show unchanged'));
    expect(screen.getByRole('button', { name: /c\.ts/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Inline' }));
    expect(screen.getByText('inline')).toBeInTheDocument();
  });

  it('puts a new version pair in the URL and asks for two different versions', async () => {
    const user = userEvent.setup();
    const { onChange } = renderPage({ from: '1.0.2', to: '1.0.2' });
    expect(await screen.findByText('Choose two different versions')).toBeInTheDocument();
    expect(request).not.toHaveBeenCalledWith('/api/assets/a1/versions/compare', expect.anything());

    await user.selectOptions(screen.getByLabelText('From'), '1.0.1');
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ from: '1.0.1', to: '1.0.2' }));
  });
});
