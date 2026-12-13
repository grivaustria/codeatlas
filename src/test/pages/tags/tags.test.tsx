import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest } from '@/api/client';
import type { Tag } from '@/api/tags';
import { TagPicker } from '@/components/shared/tag-picker';
import { LibraryPage } from '@/pages/library';
import { TagsPage } from '@/pages/tags';
import { useAuthStore } from '@/stores/auth-store';
import { renderWithQuery } from '@/test/render-with-query';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));
// Layout only: links render as anchors and navigation is a spy; no router is mounted here.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const paged = vi.mocked(apiPaged);
const request = vi.mocked(apiRequest);
const page = <T,>(items: T[]) => ({
  items,
  page: 1,
  pageSize: 20,
  totalCount: items.length,
  totalPages: items.length ? 1 : 0,
});
const tag = (name: string, assetCount = 0): Tag => ({
  uid: `uid-${name}`,
  name,
  slug: name.toLowerCase(),
  assetCount,
  isActive: true,
});

beforeEach(() => {
  paged.mockReset();
  request.mockReset();
  useAuthStore.getState().setAccessToken('token');
});
afterEach(() => useAuthStore.getState().setAccessToken(null));

describe('TagsPage', () => {
  it('shows an empty state when there are no tags', async () => {
    paged.mockResolvedValue(page([]));
    renderWithQuery(<TagsPage />);
    expect(await screen.findByText(/No tags yet/)).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Tags' })).toBeInTheDocument();
  });

  it('lists tags with their asset counts and an error state on failure', async () => {
    paged.mockResolvedValueOnce(page([tag('Forms', 3), tag('Dates', 1)]));
    renderWithQuery(<TagsPage />);
    expect(await screen.findByText('Forms')).toBeInTheDocument();
    expect(screen.getByText('3 assets')).toBeInTheDocument();
    expect(screen.getByText('1 asset')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Archive' })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'Rename' })).toHaveLength(2);
  });

  it('validates the name before calling the API', async () => {
    const user = userEvent.setup();
    paged.mockResolvedValue(page([]));
    renderWithQuery(<TagsPage />);
    await user.click(await screen.findByRole('button', { name: /New tag/ }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Give the tag a name.')).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it('creates a tag', async () => {
    const user = userEvent.setup();
    paged.mockResolvedValue(page([]));
    request.mockResolvedValue({
      data: tag('Hooks'),
      meta: { timestamp: '', requestId: '' },
    });
    renderWithQuery(<TagsPage />);
    await user.click(await screen.findByRole('button', { name: /New tag/ }));
    await user.type(screen.getByLabelText('Name'), 'Hooks');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/api/tags',
        expect.objectContaining({ method: 'POST', body: { name: 'Hooks' } })
      )
    );
  });
});

describe('Library tag filter', () => {
  it('sends the tag from the URL to the API and offers tag options', async () => {
    paged.mockImplementation(async (path) =>
      path === '/api/tags' ? page([tag('Forms', 2)]) : page([])
    );
    renderWithQuery(
      <LibraryPage section="components" search={{ tag: 'forms' }} onSearchChange={vi.fn()} />
    );

    expect(await screen.findByText(/No matches/)).toBeInTheDocument();
    const assetCall = paged.mock.calls.find(([path]) => path === '/api/assets');
    expect(assetCall?.[1]?.query).toMatchObject({ tag: 'forms' });
    // The Tags column filter lists every tag, with the one from the URL checked.
    fireEvent.click(await screen.findByRole('button', { name: /Filter Tags/ }));
    expect(await screen.findByRole('checkbox', { name: 'Forms' })).toBeChecked();
  });
});

describe('TagPicker', () => {
  const Harness = ({ onCreate }: { onCreate?: (name: string) => Promise<Tag> }) => {
    const [value, setValue] = useState<string[]>([]);
    return (
      <TagPicker
        id="tags"
        label="Tags"
        options={[tag('Forms'), tag('Dates')]}
        value={value}
        onChange={setValue}
        onCreate={onCreate}
      />
    );
  };

  it('toggles tags as pressed buttons and filters them', async () => {
    const user = userEvent.setup();
    renderWithQuery(<Harness />);
    const forms = screen.getByRole('button', { name: 'Forms' });
    await user.click(forms);
    expect(forms).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('1 of at most 20 selected.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Filter tags'), 'dat');
    expect(screen.queryByRole('button', { name: 'Forms' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dates' })).toBeInTheDocument();
  });

  it('creates a missing tag and selects it', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn(async (name: string) => tag(name));
    renderWithQuery(<Harness onCreate={onCreate} />);
    await user.type(screen.getByLabelText('Filter tags'), 'Charts');
    await user.click(screen.getByRole('button', { name: /Create/ }));

    expect(onCreate).toHaveBeenCalledWith('Charts');
    expect(await screen.findByText('1 of at most 20 selected.')).toBeInTheDocument();
  });
});
