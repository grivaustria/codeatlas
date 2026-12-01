import { describe, expect, it } from 'vitest';
import {
  createWorkspaceStore,
  isFileDirty,
  isWorkspaceDirty,
  toSaveInput,
  toSessionInput,
} from '@/components/workspace-editor/workspace-store';
import {
  COLUMN_IDS,
  DEFAULT_COLUMNS,
  restoreLayout,
} from '@/components/workspace-editor/panel-layout';
import { workspaceFile, workspaceFixture } from '@/test/fixtures';

const session = {
  openTabs: ['src/lib/units.ts', 'README.md', 'gone.ts'],
  activeFilePath: 'README.md',
  layout: { columns: { explorer: 25, editor: 75, preview: 0 } },
  lastOpenedAt: '2026-12-01T00:00:00Z',
};

describe('workspace store', () => {
  it('restores tabs, active file, layout and settings from the server', () => {
    const store = createWorkspaceStore(
      workspaceFixture({ session, settings: { fontSize: 99, tabSize: 4, wordWrap: true } })
    );
    const state = store.getState();
    expect(state.openTabs).toEqual(['src/lib/units.ts', 'README.md']);
    expect(state.activePath).toBe('README.md');
    expect(state.layout.columns?.preview).toBe(0);
    expect(state.settings).toEqual({
      fontSize: 28,
      tabSize: 4,
      wordWrap: true,
      minimap: false,
      autoRefresh: true,
    });
    expect(isWorkspaceDirty(state)).toBe(false);
  });

  it('tracks edits per file and in total', () => {
    const store = createWorkspaceStore(workspaceFixture());
    store.getState().setContent('README.md', '# Changed');
    expect(isFileDirty(store.getState(), 'README.md')).toBe(true);
    expect(isFileDirty(store.getState(), 'src/format-bytes.ts')).toBe(false);
    expect(isWorkspaceDirty(store.getState())).toBe(true);
    store.getState().setContent('README.md', '# Format bytes');
    expect(isWorkspaceDirty(store.getState())).toBe(false);
  });

  it('creates files and folders, dropping folders that are no longer empty', () => {
    const store = createWorkspaceStore(workspaceFixture());
    store.getState().createFolder('docs/guides');
    expect(store.getState().folders).toEqual(['assets', 'docs/guides']);
    store.getState().createFile('docs/guides/start.md', '# Start');
    const state = store.getState();
    expect(state.folders).toEqual(['assets']);
    expect(state.activePath).toBe('docs/guides/start.md');
    expect(state.openTabs).toContain('docs/guides/start.md');
    expect(isWorkspaceDirty(state)).toBe(true);
  });

  it('renames a folder with everything inside it, tabs included', () => {
    const store = createWorkspaceStore(workspaceFixture({ session }));
    store.getState().rename('src/lib', 'src/units');
    const state = store.getState();
    expect(Object.keys(state.files).sort()).toEqual([
      'README.md',
      'src/format-bytes.ts',
      'src/units/units.ts',
    ]);
    expect(state.openTabs).toEqual(['src/units/units.ts', 'README.md']);
    expect(isFileDirty(state, 'src/units/units.ts')).toBe(true);
  });

  it('deletes a folder recursively and keeps the emptied parent visible', () => {
    const store = createWorkspaceStore(workspaceFixture({ session }));
    store.getState().openFile('src/lib/units.ts');
    store.getState().remove('src/lib');
    let state = store.getState();
    expect(Object.keys(state.files)).not.toContain('src/lib/units.ts');
    expect(state.openTabs).toEqual(['README.md']);
    expect(state.activePath).toBe('README.md');

    store.getState().remove('src/format-bytes.ts');
    state = store.getState();
    expect(state.folders).toEqual(['assets', 'src']);
  });

  it('closes tabs without dropping dirty buffers', () => {
    const store = createWorkspaceStore(workspaceFixture({ session }));
    store.getState().setContent('README.md', 'edited');
    store.getState().closeTab('README.md');
    const state = store.getState();
    expect(state.openTabs).toEqual(['src/lib/units.ts']);
    expect(state.activePath).toBe('src/lib/units.ts');
    expect(state.files['README.md']).toBe('edited');
  });

  it('builds the save and session bodies, leaving unsaved tabs out of the session', () => {
    const store = createWorkspaceStore(workspaceFixture({ session }));
    store.getState().createFile('new.ts', 'export {};');
    const state = store.getState();
    expect(toSaveInput(state)).toEqual({
      revision: 1,
      files: [
        { path: 'README.md', content: '# Format bytes' },
        { path: 'new.ts', content: 'export {};' },
        { path: 'src/format-bytes.ts', content: 'export const formatBytes = 1;' },
        { path: 'src/lib/units.ts', content: 'export const units = [];' },
      ],
      folders: ['assets'],
    });
    expect(toSessionInput(state).openTabs).toEqual(['src/lib/units.ts', 'README.md']);
    expect(toSessionInput(state).activeFilePath).toBeNull();
  });

  it('marks saved content without discarding edits made during the save', () => {
    const store = createWorkspaceStore(workspaceFixture());
    store.getState().setContent('README.md', 'v2');
    store.getState().markSaved(
      workspaceFixture({
        revision: 2,
        files: [
          workspaceFile('README.md', 'v2'),
          workspaceFile('src/format-bytes.ts', 'export const formatBytes = 1;'),
          workspaceFile('src/lib/units.ts', 'export const units = [];'),
        ],
      })
    );
    expect(isWorkspaceDirty(store.getState())).toBe(false);
    expect(store.getState().revision).toBe(2);
  });

  it('uses a saved layout only when it is well formed', () => {
    const good = { explorer: 0, editor: 70, preview: 30 };
    expect(restoreLayout(good, COLUMN_IDS, DEFAULT_COLUMNS)).toEqual(good);
    expect(
      restoreLayout({ explorer: 50, editor: 80, preview: 0 }, COLUMN_IDS, DEFAULT_COLUMNS)
    ).toBe(DEFAULT_COLUMNS);
    expect(restoreLayout({ editor: 100 }, COLUMN_IDS, DEFAULT_COLUMNS)).toBe(DEFAULT_COLUMNS);
    expect(restoreLayout(undefined, COLUMN_IDS, DEFAULT_COLUMNS)).toBe(DEFAULT_COLUMNS);
  });
});
