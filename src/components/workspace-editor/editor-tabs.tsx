import { X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { baseName } from '@/utils/workspace-tree';
import { isFileDirty, useWorkspace } from './workspace-store';

/** Open files as tabs with an unsaved dot; closing a dirty tab keeps its buffer (FR-EDIT-04). */
export const EditorTabs = () => {
  const openTabs = useWorkspace((s) => s.openTabs);
  const activePath = useWorkspace((s) => s.activePath);
  const files = useWorkspace((s) => s.files);
  const saved = useWorkspace((s) => s.saved);
  const openFile = useWorkspace((s) => s.openFile);
  const closeTab = useWorkspace((s) => s.closeTab);

  if (openTabs.length === 0) return null;

  return (
    <div role="tablist" aria-label="Open files" className="flex overflow-x-auto border-b">
      {openTabs.map((path) => {
        const active = path === activePath;
        const dirty = isFileDirty({ files, saved }, path);
        return (
          <div
            key={path}
            className={cn(
              'group flex shrink-0 items-center border-r text-sm',
              active ? 'bg-background' : 'bg-muted/50 text-muted-foreground'
            )}
          >
            <button
              type="button"
              role="tab"
              aria-selected={active}
              title={path}
              onClick={() => openFile(path)}
              onAuxClick={(event) => (event.button === 1 ? closeTab(path) : undefined)}
              className="focus-visible:ring-ring/50 flex items-center gap-1.5 py-1.5 pr-1 pl-3 outline-none focus-visible:ring-2"
            >
              {baseName(path)}
              {dirty ? (
                <>
                  <span className="bg-primary size-2 rounded-full" aria-hidden />
                  <span className="sr-only">(unsaved)</span>
                </>
              ) : null}
            </button>
            <button
              type="button"
              aria-label={`Close ${baseName(path)}`}
              onClick={() => closeTab(path)}
              className="hover:bg-accent focus-visible:ring-ring/50 mr-1 rounded-sm p-0.5 outline-none focus-visible:ring-2"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
};
