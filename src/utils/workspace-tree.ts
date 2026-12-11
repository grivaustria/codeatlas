// Pure helpers for the workspace file tree (D-23): files are paths, empty folders are kept explicitly,
// every other folder comes from the paths below it.

export type TreeNode = {
  kind: 'file' | 'folder';
  name: string;
  path: string;
  children: TreeNode[];
};

export const baseName = (path: string): string => {
  return path.slice(path.lastIndexOf('/') + 1);
};

/** The folder holding `path`; '' at the root. */
export const parentOf = (path: string): string => {
  const slash = path.lastIndexOf('/');
  return slash < 0 ? '' : path.slice(0, slash);
};

export const joinPath = (folder: string, name: string): string => {
  return folder ? `${folder}/${name}` : name;
};

/** `a/b/c.ts` → `['a', 'a/b']`. */
export const ancestors = (path: string): string[] => {
  const parts = path.split('/');
  return parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('/'));
};

/** True when `path` is `folder` itself or inside it. */
export const isWithin = (path: string, folder: string): boolean => {
  return path === folder || path.startsWith(`${folder}/`);
};

/** Rewrites the `from` prefix of `path` to `to` (rename or move of a file or folder). */
export const movePath = (path: string, from: string, to: string): string => {
  return path === from ? to : `${to}${path.slice(from.length)}`;
};

/** Every folder in the tree: explicit ones plus the ancestors of files and folders. */
export const allFolders = (files: readonly string[], folders: readonly string[]): Set<string> => {
  const result = new Set<string>();
  for (const path of [...files, ...folders]) ancestors(path).forEach((a) => result.add(a));
  folders.forEach((f) => result.add(f));
  return result;
};

/** True when another file or folder already uses `path` (case-insensitive, as on the server). */
export const pathTaken = (path: string, files: readonly string[], folders: readonly string[]) => {
  const wanted = path.toLowerCase();
  return [...files, ...allFolders(files, folders)].some((p) => p.toLowerCase() === wanted);
};

const compareNodes = (a: TreeNode, b: TreeNode): number => {
  if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
};

/** Nested nodes, folders first, then names in natural order. */
export const buildTree = (files: readonly string[], folders: readonly string[]): TreeNode[] => {
  const root: TreeNode = { kind: 'folder', name: '', path: '', children: [] };
  const byPath = new Map<string, TreeNode>([['', root]]);
  const sortedFolders = [...allFolders(files, folders)].sort(
    (a, b) => a.split('/').length - b.split('/').length
  );
  for (const folder of sortedFolders) {
    const node: TreeNode = { kind: 'folder', name: baseName(folder), path: folder, children: [] };
    byPath.get(parentOf(folder))?.children.push(node);
    byPath.set(folder, node);
  }
  for (const file of files) {
    byPath
      .get(parentOf(file))
      ?.children.push({ kind: 'file', name: baseName(file), path: file, children: [] });
  }
  const sortDeep = (node: TreeNode) => {
    node.children.sort(compareNodes);
    node.children.forEach(sortDeep);
  };
  sortDeep(root);
  return root.children;
};

/** Paths in the order the tree shows them (folders expanded); used for keyboard navigation. */
export const flattenTree = (
  nodes: readonly TreeNode[],
  expanded: ReadonlySet<string>
): TreeNode[] => {
  return nodes.flatMap((node) =>
    node.kind === 'folder' && expanded.has(node.path)
      ? [node, ...flattenTree(node.children, expanded)]
      : [node]
  );
};
