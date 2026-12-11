import { useMemo, useState, type KeyboardEvent } from 'react';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/utils/cn';
import { useWorkspace } from './workspace-store';
import { useReturnFocus } from '@/hooks/use-return-focus';

type QuickOpenDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const MAX_RESULTS = 20;

/** Ctrl+P: type part of a path, arrows to choose, Enter to open (FR-EDIT-03). */
export const QuickOpenDialog = ({ open, onOpenChange }: QuickOpenDialogProps) => {
  const files = useWorkspace((s) => s.files);
  const openFile = useWorkspace((s) => s.openFile);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return Object.keys(files)
      .filter((p) => p.toLowerCase().includes(needle))
      .sort((a, b) => a.length - b.length || a.localeCompare(b))
      .slice(0, MAX_RESULTS);
  }, [files, query]);
  const selected = Math.min(index, Math.max(results.length - 1, 0));

  const close = (next: boolean) => {
    if (!next) {
      setQuery('');
      setIndex(0);
    }
    onOpenChange(next);
  };

  const choose = (path: string | undefined) => {
    if (!path) return;
    openFile(path);
    close(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const keys: Record<string, () => void> = {
      ArrowDown: () => setIndex(Math.min(selected + 1, results.length - 1)),
      ArrowUp: () => setIndex(Math.max(selected - 1, 0)),
      Enter: () => choose(results[selected]),
    };
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  };

  const returnFocus = useReturnFocus(open);
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent onCloseAutoFocus={returnFocus} className="gap-2 p-3">
        <DialogTitle className="sr-only">Go to file</DialogTitle>
        <DialogDescription className="sr-only">
          Type part of a file path, choose with the arrow keys and press Enter.
        </DialogDescription>
        <Input
          autoFocus
          aria-label="File name"
          role="combobox"
          aria-expanded
          aria-controls="quick-open-results"
          aria-activedescendant={results[selected] ? `quick-open-${selected}` : undefined}
          placeholder="Go to file…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
        />
        <ul
          id="quick-open-results"
          role="listbox"
          aria-label="Files"
          className="max-h-72 overflow-auto"
        >
          {results.length === 0 ? (
            <li className="text-muted-foreground p-2 text-sm">No matching files.</li>
          ) : (
            results.map((path, i) => (
              <li
                key={path}
                id={`quick-open-${i}`}
                role="option"
                aria-selected={i === selected}
                onClick={() => choose(path)}
                className={cn(
                  'cursor-pointer rounded-sm px-2 py-1 font-mono text-sm',
                  i === selected ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
                )}
              >
                {path}
              </li>
            ))
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
};
