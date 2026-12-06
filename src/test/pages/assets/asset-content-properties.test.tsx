import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest } from '@/api/client';
import type { VersionProperty } from '@/api/versions';
import { AssetContentPage } from '@/pages/assets/content';
import {
  contentSchema,
  toFormValues,
  toSnapshotBodyFromForm,
} from '@/pages/assets/content/content-schema';
import { EMPTY_PROPERTY } from '@/pages/assets/content/property-form';
import { assetFixture, result, versionFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';
import { toSnapshotBody } from '@/utils/version-input';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const request = vi.mocked(apiRequest);

const properties: VersionProperty[] = [
  {
    name: 'size',
    label: 'Size',
    kind: 'select',
    schema: { options: ['sm', 'lg'] },
    defaultValue: 'lg',
    isRequired: true,
  },
  {
    name: 'style',
    label: 'style',
    kind: 'object',
    schema: null,
    defaultValue: { padding: 4 },
    isRequired: false,
  },
  {
    name: 'count',
    label: 'Count',
    kind: 'number',
    schema: { min: 0, max: 9 },
    defaultValue: null,
    isRequired: false,
  },
];

beforeEach(() => {
  request.mockReset();
  vi.mocked(apiPaged).mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0,
  });
});

describe('property rows (mirror the server)', () => {
  it('round-trips the properties of a version, so saving never drops them', () => {
    const version = versionFixture({ properties });
    expect(toSnapshotBody(version).properties).toHaveLength(3);
    const values = toFormValues(toSnapshotBody(version), {});
    expect(contentSchema.safeParse(values).success).toBe(true);
    expect(toSnapshotBodyFromForm(values).properties).toEqual([
      {
        name: 'size',
        label: 'Size',
        kind: 'select',
        schema: { options: ['sm', 'lg'] },
        defaultValue: 'lg',
        isRequired: true,
      },
      {
        name: 'style',
        label: null,
        kind: 'object',
        schema: null,
        defaultValue: { padding: 4 },
        isRequired: false,
      },
      {
        name: 'count',
        label: 'Count',
        kind: 'number',
        schema: { min: 0, max: 9 },
        defaultValue: null,
        isRequired: false,
      },
    ]);
  });

  it('flags bad names, duplicates, options, ranges and defaults', () => {
    const values = toFormValues(toSnapshotBody(undefined), {});
    values.properties = [
      { ...EMPTY_PROPERTY, name: 'my-prop' },
      { ...EMPTY_PROPERTY, name: 'a' },
      { ...EMPTY_PROPERTY, name: 'a' },
      { ...EMPTY_PROPERTY, name: 'b', kind: 'select', options: 'x\nx' },
      { ...EMPTY_PROPERTY, name: 'c', kind: 'number', min: '5', max: '1' },
      { ...EMPTY_PROPERTY, name: 'd', kind: 'color', defaultText: 'red' },
      { ...EMPTY_PROPERTY, name: 'e', kind: 'array', itemKind: 'number', defaultText: '["x"]' },
      { ...EMPTY_PROPERTY, name: 'f', kind: 'object', defaultText: '{oops' },
    ];
    const parsed = contentSchema.safeParse(values);
    expect(parsed.success).toBe(false);
    expect(parsed.error!.issues.map((i) => i.path.join('.'))).toEqual(
      expect.arrayContaining([
        'properties.0.name',
        'properties.2.name',
        'properties.3.options',
        'properties.4.max',
        'properties.5.defaultText',
        'properties.6.defaultText',
        'properties.7.defaultText',
      ])
    );
  });
});

describe('Edit content → Properties', () => {
  it('adds a property and saves it with the next version', async () => {
    const user = userEvent.setup();
    request.mockImplementation(async (path: string) =>
      path.endsWith('/versions/current') ? result(versionFixture()) : result(assetFixture())
    );
    renderWithQuery(<AssetContentPage slug="format-bytes" part="properties" />);

    await user.click(await screen.findByRole('button', { name: /Add property/ }));
    await user.type(screen.getByLabelText('Property 1 name'), 'tone');
    await user.selectOptions(screen.getByLabelText('Kind'), 'select');
    await user.type(screen.getByLabelText('Options (one per line)'), 'calm{Enter}loud');
    await user.type(screen.getByLabelText('Default (optional)'), 'loud');
    await user.click(screen.getByRole('button', { name: /Save version/ }));

    await user.type(
      await screen.findByLabelText('What changed? (optional)'),
      'Add the tone property'
    );
    request.mockResolvedValueOnce(result(versionFixture({ version: '1.0.2' })));
    await user.click(screen.getByRole('button', { name: 'Save version' }));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/api/assets/a1/versions',
        expect.objectContaining({ method: 'POST' })
      )
    );
    const body = request.mock.calls.find(([, o]) => o?.method === 'POST')![1]!.body as {
      properties: unknown[];
    };
    expect(body.properties).toEqual([
      {
        name: 'tone',
        label: null,
        kind: 'select',
        schema: { options: ['calm', 'loud'] },
        defaultValue: 'loud',
        isRequired: false,
      },
    ]);
  });
});
