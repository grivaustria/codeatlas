import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FileTree } from '@/components/workspace-editor/explorer/file-tree';
import {
  createWorkspaceStore,
  WorkspaceStoreContext,
} from '@/components/workspace-editor/workspace-store';
import { workspaceFixture } from '@/test/fixtures';

const renderTree = () => {
  const store = createWorkspaceStore(workspaceFixture());
  render(
    <WorkspaceStoreContext.Provider value={store}>
      <FileTree />
    </WorkspaceStoreContext.Provider>
  );
  return store;
};

const row = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

describe('file explorer', () => {
  it('shows nested files and empty folders, folders first', () => {
    renderTree();
    const tree = screen.getByRole('tree', { name: 'Workspace files' });
    const names = within(tree)
      .getAllByRole('treeitem')
      .map((item) => item.querySelector('[data-tree-path]')?.getAttribute('data-tree-path'));
    expect(names).toEqual([
      'assets',
      'src',
      'src/lib',
      'src/lib/units.ts',
      'src/format-bytes.ts',
      'README.md',
    ]);
  });

  it('opens a file on click and marks edited files as unsaved', async () => {
    const store = renderTree();
    await userEvent.click(row('README.md'));
    expect(store.getState().activePath).toBe('README.md');
    store.getState().setContent('README.md', 'changed');
    expect(await screen.findByText('(unsaved)')).toBeInTheDocument();
  });

  it('creates a file in the selected folder and validates the name', async () => {
    const store = renderTree();
    await userEvent.click(row('src'));
    await userEvent.click(screen.getByRole('button', { name: 'New file' }));
    const name = screen.getByLabelText('Name');

    await userEvent.type(name, 'Format-Bytes.ts');
    await userEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(await screen.findByText('A file or folder with this name exists.')).toBeInTheDocument();

    await userEvent.clear(name);
    await userEvent.type(name, 'bad name.ts');
    await userEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(await screen.findByText(/Use only letters/)).toBeInTheDocument();

    await userEvent.clear(name);
    await userEvent.type(name, 'parse.ts');
    await userEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(store.getState().files['src/parse.ts']).toBe('');
    expect(store.getState().activePath).toBe('src/parse.ts');
  });

  it('renames through the dialog', async () => {
    const store = renderTree();
    await userEvent.click(screen.getByRole('button', { name: 'Rename lib' }));
    const name = screen.getByLabelText('Name');
    expect(name).toHaveValue('lib');
    await userEvent.clear(name);
    await userEvent.type(name, 'units');
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
    expect(Object.keys(store.getState().files)).toContain('src/units/units.ts');
  });

  it('asks before deleting a folder and its files', async () => {
    const store = renderTree();
    await userEvent.click(screen.getByRole('button', { name: 'Delete src' }));
    expect(screen.getByText(/the 2 file\(s\) in it/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(Object.keys(store.getState().files)).toHaveLength(3);

    await userEvent.click(screen.getByRole('button', { name: 'Delete src' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(Object.keys(store.getState().files)).toEqual(['README.md']);
  });

  it('moves focus with the arrow keys and collapses folders', async () => {
    renderTree();
    row('assets').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(row('src')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.queryByRole('button', { name: /^units\.ts/ })).not.toBeInTheDocument();
    await userEvent.keyboard('{ArrowRight}');
    expect(row('units.ts')).toBeInTheDocument();
  });
});
