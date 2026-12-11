import { FilePlus, FolderPlus } from 'lucide-react';
import { useMemo, useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  allFolders,
  buildTree,
  flattenTree,
  isWithin,
  parentOf,
  type TreeNode as Node,
} from '@/utils/workspace-tree';
import { isFileDirty, useWorkspace } from '../workspace-store';
import { EntryDialog } from './entry-dialog';
import { TreeNode } from './tree-node';
import type { EntryContext, EntryMode } from './entry-schema';
import { useReturnFocus } from '@/hooks/use-return-focus';

/** The explorer: a keyboard-navigable tree with create, rename and delete (FR-EDIT-01). */
export const FileTree = () => {
  const files = useWorkspace((s) => s.files);
  const saved = useWorkspace((s) => s.saved);
  const folders = useWorkspace((s) => s.folders);
  const activePath = useWorkspace((s) => s.activePath);
  const openFile = useWorkspace((s) => s.openFile);
  const createFile = useWorkspace((s) => s.createFile);
  const createFolder = useWorkspace((s) => s.createFolder);
  const rename = useWorkspace((s) => s.rename);
  const remove = useWorkspace((s) => s.remove);

  const paths = useMemo(() => Object.keys(files), [files]);
  const tree = useMemo(() => buildTree(paths, folders), [paths, folders]);
  // Every folder starts expanded; collapsing is remembered while the editor is open.
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const expanded = useMemo(() => {
    const all = allFolders(paths, folders);
    collapsed.forEach((c) => all.delete(c));
    return all;
  }, [paths, folders, collapsed]);
  const [focused, setFocused] = useState<string | null>(null);
  const [selected, setSelected] = useState<Node | null>(null);
  const [entry, setEntry] = useState<{ mode: EntryMode; context: EntryContext } | null>(null);
  const [deleting, setDeleting] = useState<Node | null>(null);

  const visible = flattenTree(tree, expanded);
  const tabStop = focused && visible.some((n) => n.path === focused) ? focused : visible[0]?.path;

  const toggle = (path: string, open?: boolean) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (open ?? next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });

  const activate = (node: Node) => {
    setSelected(node);
    if (node.kind === 'folder') toggle(node.path);
    else openFile(node.path);
  };

  const targetFolder = () => {
    if (!selected) return '';
    return selected.kind === 'folder' ? selected.path : parentOf(selected.path);
  };

  const startEntry = (mode: EntryMode, current?: string) =>
    setEntry({
      mode,
      context: {
        folder: current ? parentOf(current) : targetFolder(),
        current,
        files: paths,
        folders,
      },
    });

  const submitEntry = (path: string) => {
    if (!entry) return;
    if (entry.mode === 'file') createFile(path);
    if (entry.mode === 'folder') createFolder(path);
    if (entry.mode === 'rename' && entry.context.current) rename(entry.context.current, path);
  };

  const focusRow = (path: string | undefined) => {
    if (!path) return;
    setFocused(path);
    document.querySelector<HTMLElement>(`[data-tree-path="${CSS.escape(path)}"]`)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const index = visible.findIndex((n) => n.path === tabStop);
    const node = visible[index];
    if (!node) return;
    const keys: Record<string, () => void> = {
      ArrowDown: () => focusRow(visible[index + 1]?.path),
      ArrowUp: () => focusRow(visible[index - 1]?.path),
      Home: () => focusRow(visible[0]?.path),
      End: () => focusRow(visible[visible.length - 1]?.path),
      ArrowRight: () => {
        if (node.kind === 'folder' && !expanded.has(node.path)) toggle(node.path, true);
        else if (node.kind === 'folder') focusRow(node.children[0]?.path);
      },
      ArrowLeft: () => {
        if (node.kind === 'folder' && expanded.has(node.path)) toggle(node.path, false);
        else focusRow(parentOf(node.path) || undefined);
      },
      F2: () => startEntry('rename', node.path),
      Delete: () => setDeleting(node),
    };
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  };

  const deletingFiles = deleting ? paths.filter((p) => isWithin(p, deleting.path)).length : 0;

  const returnFocus = useReturnFocus(deleting !== null);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b px-2 py-1">
        <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          Explorer
        </span>
        <div className="flex">
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="New file"
            onClick={() => startEntry('file')}
          >
            <FilePlus aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="New folder"
            onClick={() => startEntry('folder')}
          >
            <FolderPlus aria-hidden />
          </Button>
        </div>
      </div>
      {tree.length === 0 ? (
        <p className="text-muted-foreground p-3 text-sm">No files yet. Create one to start.</p>
      ) : (
        <ul
          role="tree"
          aria-label="Workspace files"
          className="min-h-0 flex-1 overflow-auto p-1"
          onKeyDown={onKeyDown}
        >
          {tree.map((node) => (
            <TreeNode
              key={node.path}
              node={node}
              depth={0}
              expanded={expanded}
              focused={tabStop ?? null}
              activePath={activePath}
              isDirty={(path) => isFileDirty({ files, saved }, path)}
              onActivate={activate}
              onFocus={setFocused}
              onRename={(path) => startEntry('rename', path)}
              onDelete={setDeleting}
            />
          ))}
        </ul>
      )}

      <EntryDialog
        mode={entry?.mode ?? null}
        context={entry?.context ?? { folder: '', files: paths, folders }}
        onOpenChange={(open) => (open ? undefined : setEntry(null))}
        onSubmit={submitEntry}
      />

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => (open ? undefined : setDeleting(null))}
      >
        <DialogContent onCloseAutoFocus={returnFocus}>
          <DialogHeader>
            <DialogTitle>Delete {deleting?.name}?</DialogTitle>
            <DialogDescription>
              {deleting?.kind === 'folder'
                ? `The folder and the ${deletingFiles} file(s) in it are removed from the drafts.`
                : 'The file is removed from the drafts.'}{' '}
              Nothing changes on the server until you save; saved versions are never affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleting) remove(deleting.path);
                setDeleting(null);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
