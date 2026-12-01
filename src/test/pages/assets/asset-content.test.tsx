import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPaged, apiRequest } from '@/api/client';
import { SaveVersionDialog } from '@/components/shared/save-version-dialog';
import { AssetContentPage } from '@/pages/assets/content';
import {
  contentSchema,
  toFormValues,
  toSnapshotBodyFromForm,
} from '@/pages/assets/content/content-schema';
import { pathProblem } from '@/utils/asset-path';
import { assetFixture, result, versionFixture } from '@/test/fixtures';
import { renderWithQuery } from '@/test/render-with-query';
import { navigateSpy } from '@/test/router-mock';
import { nextVersion, toSnapshotBody } from '@/utils/version-input';

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPaged: vi.fn(),
  apiRequest: vi.fn(),
}));
// Layout only: links render as anchors and navigation is a spy; no router is mounted here.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

const paged = vi.mocked(apiPaged);
const request = vi.mocked(apiRequest);

beforeEach(() => {
  paged.mockReset();
  request.mockReset();
  navigateSpy.mockReset();
  paged.mockResolvedValue({ items: [], page: 1, pageSize: 10, totalCount: 0, totalPages: 0 });
});

describe('content rules (mirror the server)', () => {
  it.each(['../secret.ts', '/abs.ts', 'C:/x.ts', 'src//a.ts', 'src/./a.ts', 'my file.ts', ''])(
    'rejects the path %s',
    (path) => expect(pathProblem(path)).not.toBeNull()
  );

  it('accepts and normalises a Windows-style relative path', () => {
    expect(pathProblem('src\\hooks\\use-toggle.ts')).toBeNull();
  });

  it('flags duplicate paths, invalid JSON and bad package names', () => {
    const values = toFormValues(toSnapshotBody(undefined), {});
    values.files = [
      { path: 'src/a.ts', language: '', content: '' },
      { path: 'SRC/A.ts', language: '', content: '' },
    ];
    values.examples = [
      { title: 'One', description: '', sampleCode: '', inputJson: '{nope', expectedOutputJson: '' },
    ];
    values.dependencies = [
      {
        kind: 'npm',
        packageName: 'Bad Name',
        versionRange: '',
        dependsOnAssetUid: '',
        assetLabel: '',
      },
      { kind: 'asset', packageName: '', versionRange: '', dependsOnAssetUid: '', assetLabel: '' },
    ];
    const parsed = contentSchema.safeParse(values);
    expect(parsed.success).toBe(false);
    const paths = parsed.error!.issues.map((i) => i.path.join('.'));
    expect(paths).toEqual(
      expect.arrayContaining([
        'files.1.path',
        'examples.0.inputJson',
        'dependencies.0.packageName',
        'dependencies.1.dependsOnAssetUid',
      ])
    );
  });

  it('round-trips a version into a request body, dropping blank docs', () => {
    const version = versionFixture();
    const values = toFormValues(toSnapshotBody(version), {});
    expect(values.docs).toHaveLength(11);
    const body = toSnapshotBodyFromForm(values);
    expect(body.docs.map((d) => d.section)).toEqual(['overview', 'edgeCases']);
    expect(body.files).toHaveLength(2);
    expect(body.dependencies).toEqual([
      { kind: 'npm', packageName: 'clsx', versionRange: '^2.1.0' },
    ]);
  });

  it('predicts the next version number', () => {
    expect(nextVersion('1.2.3', 'patch')).toBe('1.2.4');
    expect(nextVersion('1.2.3', 'minor')).toBe('1.3.0');
    expect(nextVersion('1.2.3', 'major')).toBe('2.0.0');
    expect(nextVersion(null, 'major')).toBe('1.0.0');
  });
});

describe('AssetContentPage', () => {
  function mockAsset() {
    request.mockImplementation(async (path: string) =>
      path.endsWith('/versions/current') ? result(versionFixture()) : result(assetFixture())
    );
  }

  it('has no Files part and keeps the files of the version unchanged on save (D-39)', async () => {
    const user = userEvent.setup();
    mockAsset();
    renderWithQuery(<AssetContentPage slug="format-bytes" />);

    const tabs = await screen.findByRole('tablist', { name: 'Content' });
    expect(
      within(tabs)
        .getAllByRole('tab')
        .map((t) => t.textContent)
    ).toEqual(['Documentation', 'Examples', 'Dependencies', 'Properties']);
    expect(screen.getByRole('link', { name: 'editor' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Overview (Markdown)'), ' More.');
    await user.click(screen.getByRole('button', { name: /Save version/ }));
    await user.type(await screen.findByLabelText('What changed?'), 'Overview wording');
    request.mockResolvedValueOnce(result(versionFixture({ version: '1.0.2' })));
    await user.click(screen.getByRole('button', { name: 'Save version' }));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/api/assets/a1/versions',
        expect.objectContaining({ method: 'POST' })
      )
    );
    const body = request.mock.calls.find(([, o]) => o?.method === 'POST')![1]!.body as {
      files: { path: string; content: string }[];
    };
    expect(body.files.map((f) => [f.path, f.content])).toEqual(
      versionFixture().files.map((f) => [f.path, f.content])
    );
  });

  it('saves a changed document as the next version and returns to the history', async () => {
    const user = userEvent.setup();
    mockAsset();
    renderWithQuery(<AssetContentPage slug="format-bytes" part="docs" section="usage" />);

    const usage = await screen.findByLabelText('Usage (Markdown)');
    await user.type(usage, 'Call it with **bytes**.');
    expect(screen.getByText('bytes', { selector: 'strong' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Save version/ }));

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('1.0.2');
    await user.click(screen.getByRole('radio', { name: /Minor/ }));
    expect(screen.getByTestId('next-version')).toHaveTextContent('1.1.0');
    await user.click(screen.getByRole('button', { name: 'Save version' }));
    expect(await screen.findByText('Describe what changed.')).toBeInTheDocument();
    expect(request.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false);

    await user.type(screen.getByLabelText('What changed?'), 'Usage section');
    request.mockResolvedValueOnce(result(versionFixture({ version: '1.1.0' })));
    await user.click(screen.getByRole('button', { name: 'Save version' }));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/api/assets/a1/versions',
        expect.objectContaining({ method: 'POST' })
      )
    );
    const body = request.mock.calls.find(([, o]) => o?.method === 'POST')![1]!.body as {
      bump: string;
      baseVersion: string;
      changeDescription: string;
      docs: { section: string; markdown: string }[];
    };
    expect(body.bump).toBe('minor');
    expect(body.changeDescription).toBe('Usage section');
    expect(body.baseVersion).toBe('1.0.1');
    expect(body.docs.map((d) => d.section)).toEqual(['overview', 'usage', 'edgeCases']);
    await waitFor(() =>
      expect(navigateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ search: { tab: 'history' } })
      )
    );
  });
});

describe('SaveVersionDialog', () => {
  it('offers no bump for the first version, requires a description and limits it', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => versionFixture({ version: '1.0.0' }));
    const onSaved = vi.fn();
    renderWithQuery(
      <SaveVersionDialog
        open
        onOpenChange={vi.fn()}
        baseVersion={null}
        onSubmit={onSubmit}
        onSaved={onSaved}
      />
    );
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getByTestId('next-version')).toHaveTextContent('1.0.0');
    await user.click(screen.getByRole('button', { name: 'Save version' }));
    expect(await screen.findByText('Describe what changed.')).toBeInTheDocument();

    await user.click(screen.getByLabelText('What changed?'));
    await user.paste('x'.repeat(1001));
    await user.click(screen.getByRole('button', { name: 'Save version' }));
    expect(await screen.findByText('At most 1000 characters.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('What changed?'));
    await user.type(screen.getByLabelText('What changed?'), '  First release  ');
    await user.click(screen.getByRole('button', { name: 'Save version' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ bump: 'patch', changeDescription: 'First release' })
    );
    expect(onSaved).toHaveBeenCalled();
  });
});
