import { ChevronDown, ChevronRight, FileText, Folder, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import type { TreeNode as Node } from '@/utils/workspace-tree';

type TreeNodeProps = {
  node: Node;
  depth: number;
  expanded: ReadonlySet<string>;
  focused: string | null;
  activePath: string | null;
  isDirty: (path: string) => boolean;
  onActivate: (node: Node) => void;
  onFocus: (path: string) => void;
  onRename: (path: string) => void;
  onDelete: (node: Node) => void;
};

/** One tree row (role treeitem) and, when expanded, its children. Focus is roving (one tab stop). */
export const TreeNode = (props: TreeNodeProps) => {
  const { node, depth, expanded, focused, activePath, isDirty, onActivate, onFocus } = props;
  const isFolder = node.kind === 'folder';
  const isOpen = isFolder && expanded.has(node.path);
  const dirty = !isFolder && isDirty(node.path);
  const Chevron = isOpen ? ChevronDown : ChevronRight;
  const Icon = isFolder ? Folder : FileText;

  return (
    <li
      role="treeitem"
      aria-expanded={isFolder ? isOpen : undefined}
      aria-selected={node.path === activePath}
      className="list-none"
    >
      <div
        className={cn(
          'group flex items-center gap-1 rounded-sm pr-1 text-sm',
          node.path === activePath ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
        )}
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
      >
        <button
          type="button"
          data-tree-path={node.path}
          tabIndex={focused === node.path ? 0 : -1}
          onFocus={() => onFocus(node.path)}
          onClick={() => onActivate(node)}
          className="focus-visible:ring-ring/50 flex min-w-0 flex-1 items-center gap-1 rounded-sm py-1 text-left outline-none focus-visible:ring-2"
        >
          {isFolder ? (
            <Chevron className="text-muted-foreground size-3.5 shrink-0" aria-hidden />
          ) : (
            <span className="w-3.5 shrink-0" aria-hidden />
          )}
          <Icon className="text-muted-foreground size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{node.name}</span>
          {dirty ? (
            <>
              <span className="bg-primary ml-auto size-2 shrink-0 rounded-full" aria-hidden />
              <span className="sr-only">(unsaved)</span>
            </>
          ) : null}
        </button>
        <div className="flex opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="size-6"
            aria-label={`Rename ${node.name}`}
            onClick={() => props.onRename(node.path)}
          >
            <Pencil className="size-3" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-6"
            aria-label={`Delete ${node.name}`}
            onClick={() => props.onDelete(node)}
          >
            <Trash2 className="size-3" aria-hidden />
          </Button>
        </div>
      </div>
      {isOpen && node.children.length > 0 ? (
        <ul role="group">
          {node.children.map((child) => (
            <TreeNode key={child.path} {...props} node={child} depth={depth + 1} />
          ))}
        </ul>
      ) : null}
    </li>
  );
};
