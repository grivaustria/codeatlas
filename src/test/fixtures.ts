import type { Asset } from '@/api/assets';
import type { License } from '@/api/classification';
import type { VersionDetail } from '@/api/versions';
import type { Workspace, WorkspaceFile } from '@/api/workspaces';

/** An asset as the API returns it; override what a test cares about. */
export const assetFixture = (overrides: Partial<Asset> = {}): Asset => {
  return {
    uid: 'a1',
    slug: 'format-bytes',
    name: 'Format bytes',
    summary: 'Short human-readable sizes.',
    visibility: 'Public',
    type: { code: 'helper', name: 'Helper function' },
    category: null,
    technology: { code: 'typescript', name: 'TypeScript' },
    createdAt: '2026-11-30T00:00:00Z',
    updatedAt: null,
    isActive: true,
    tags: [{ slug: 'numbers', name: 'Numbers' }],
    currentVersion: '1.0.1',
    viewCount: 3,
    isFavorite: false,
    license: null,
    copyrightHolder: null,
    copyrightYear: null,
    ...overrides,
  };
};

export const versionFixture = (overrides: Partial<VersionDetail> = {}): VersionDetail => {
  return {
    version: '1.0.1',
    changeDescription: 'Add the helper',
    createdAt: '2026-11-30T00:00:00Z',
    isCurrent: true,
    restoredFrom: null,
    files: [
      {
        path: 'src/format-bytes.ts',
        language: 'typescript',
        content: 'export const formatBytes = (n: number) => `${n} B`;',
        sizeBytes: 50,
        sha256: 'a'.repeat(64),
      },
      {
        path: 'src/format-bytes.test.ts',
        language: 'typescript',
        content: "it('formats', () => {});",
        sizeBytes: 24,
        sha256: 'b'.repeat(64),
      },
    ],
    docs: [
      { section: 'overview', markdown: 'Turns **1024** into 1 KB.' },
      { section: 'edgeCases', markdown: 'Negative numbers throw.' },
    ],
    examples: [
      {
        title: 'Kilobytes',
        description: null,
        sampleCode: 'formatBytes(1024)',
        inputJson: '[1024]',
        expectedOutputJson: '"1 KB"',
      },
    ],
    dependencies: [{ kind: 'npm', packageName: 'clsx', versionRange: '^2.1.0', asset: null }],
    properties: [],
    ...overrides,
  };
};

/** The `{ data, meta }` shape `apiRequest` resolves with. */
export const result = <T>(data: T) => {
  return { data, meta: { timestamp: '', requestId: '' } };
};

export const workspaceFile = (path: string, content: string): WorkspaceFile => {
  return {
    path,
    language: 'typescript',
    content,
    sizeBytes: content.length,
    sha256: 'b'.repeat(64),
  };
};

/** An asset workspace as the API returns it: three files, one empty folder, no session yet. */
export const workspaceFixture = (overrides: Partial<Workspace> = {}): Workspace => {
  return {
    uid: 'w1',
    name: 'Format bytes',
    kind: 'asset',
    template: null,
    assetUid: 'a1',
    assetSlug: 'format-bytes',
    baseVersion: '1.0.1',
    currentVersion: '1.0.1',
    revision: 1,
    files: [
      workspaceFile('README.md', '# Format bytes'),
      workspaceFile('src/format-bytes.ts', 'export const formatBytes = 1;'),
      workspaceFile('src/lib/units.ts', 'export const units = [];'),
    ],
    folders: ['assets'],
    settings: null,
    session: null,
    ...overrides,
  };
};

/** The built-in licences as the API lists them (seeded reference data). */
export const licenseFixtures = (): License[] => {
  return [
    {
      uid: 'l1',
      code: 'all-rights-reserved',
      spdxId: null,
      name: 'All rights reserved',
      summary: 'No licence is granted.',
      requirements: 'Ask the copyright holder for written permission before any reuse.',
      fullTextUrl: null,
      sortOrder: 10,
      isActive: true,
    },
    {
      uid: 'l2',
      code: 'mit',
      spdxId: 'MIT',
      name: 'MIT License',
      summary: 'Anyone may use, copy, modify and distribute it, keeping the notice.',
      requirements: 'Include the copyright notice and the MIT License text.',
      fullTextUrl: 'https://opensource.org/license/mit',
      sortOrder: 20,
      isActive: true,
    },
  ];
};
