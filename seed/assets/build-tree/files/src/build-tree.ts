export type FlatNode = { id: string; parentId: string | null; order?: number };

export type TreeNode<T extends FlatNode> = T & { children: TreeNode<T>[] };

/**
 * O(n): rows whose parent is missing become roots (so nothing disappears). Siblings are sorted by
 * `order`, then by input order. Cycles are broken by treating the repeated node as a root.
 */
export function buildTree<T extends FlatNode>(rows: readonly T[]): TreeNode<T>[] {
  const nodes = new Map<string, TreeNode<T>>(rows.map((r) => [r.id, { ...r, children: [] }]));
  const roots: TreeNode<T>[] = [];
  nodes.forEach((node) => {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent && !isAncestor(node, parent, nodes)) parent.children.push(node);
    else roots.push(node);
  });
  const sort = (list: TreeNode<T>[]) => {
    list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    list.forEach((n) => sort(n.children));
  };
  sort(roots);
  return roots;
}

function isAncestor<T extends FlatNode>(node: TreeNode<T>, candidate: TreeNode<T>, nodes: Map<string, TreeNode<T>>): boolean {
  const seen = new Set<string>();
  let current: TreeNode<T> | undefined = candidate;
  while (current && !seen.has(current.id)) {
    if (current.id === node.id) return true;
    seen.add(current.id);
    current = current.parentId ? nodes.get(current.parentId) : undefined;
  }
  return false;
}
