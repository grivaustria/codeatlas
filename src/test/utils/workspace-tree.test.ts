import { describe, expect, it } from 'vitest';
import { pathProblem } from '@/utils/asset-path';
import { languageFromPath } from '@/utils/language-map';
import {
  ancestors,
  buildTree,
  flattenTree,
  movePath,
  parentOf,
  pathTaken,
} from '@/utils/workspace-tree';

describe('workspace tree', () => {
  it('builds nested folders first, including empty ones', () => {
    const tree = buildTree(['src/b.ts', 'src/lib/a.ts', 'README.md'], ['assets', 'src/empty']);
    expect(tree.map((n) => `${n.kind}:${n.path}`)).toEqual([
      'folder:assets',
      'folder:src',
      'file:README.md',
    ]);
    const src = tree[1];
    expect(src.children.map((n) => n.path)).toEqual(['src/empty', 'src/lib', 'src/b.ts']);
    expect(src.children[1].children.map((n) => n.path)).toEqual(['src/lib/a.ts']);
  });

  it('flattens only expanded folders', () => {
    const tree = buildTree(['src/a.ts', 'z.ts'], []);
    expect(flattenTree(tree, new Set()).map((n) => n.path)).toEqual(['src', 'z.ts']);
    expect(flattenTree(tree, new Set(['src'])).map((n) => n.path)).toEqual([
      'src',
      'src/a.ts',
      'z.ts',
    ]);
  });

  it('computes parents, ancestors and moves', () => {
    expect(parentOf('a/b/c.ts')).toBe('a/b');
    expect(parentOf('c.ts')).toBe('');
    expect(ancestors('a/b/c.ts')).toEqual(['a', 'a/b']);
    expect(movePath('src/lib/a.ts', 'src/lib', 'src/utils')).toBe('src/utils/a.ts');
    expect(movePath('src/lib', 'src/lib', 'lib')).toBe('lib');
  });

  it('treats paths case-insensitively when checking for clashes', () => {
    expect(pathTaken('SRC', ['src/a.ts'], [])).toBe(true);
    expect(pathTaken('src/A.ts', ['src/a.ts'], [])).toBe(true);
    expect(pathTaken('docs', ['src/a.ts'], ['docs'])).toBe(true);
    expect(pathTaken('other.ts', ['src/a.ts'], [])).toBe(false);
  });

  it('mirrors the server path rules and language map', () => {
    expect(pathProblem('../x.ts')).not.toBeNull();
    expect(pathProblem('C:/x.ts')).not.toBeNull();
    expect(pathProblem('src/ok-file_1.ts')).toBeNull();
    expect(languageFromPath('src/a.tsx')).toBe('typescript');
    expect(languageFromPath('styles/site.CSS')).toBe('css');
    expect(languageFromPath('Makefile')).toBe('plaintext');
    expect(languageFromPath('.env')).toBe('plaintext');
  });
});
