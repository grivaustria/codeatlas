import { useNavigate } from '@tanstack/react-router';
import { FileCode2, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearch } from '@/api/search';
import type { SearchMatch } from '@/api/search';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { NAV_ITEMS } from '@/layouts/nav-items';
import { useIsSignedIn } from '@/stores/auth-store';
import { cn } from '@/utils/cn';
import { useReturnFocus } from '@/hooks/use-return-focus';

type Command = {
  id: string;
  label: string;
  hint: string;
  to: string;
  params?: Record<string, string>;
};

const MATCH_HINT: Record<SearchMatch, string> = {
  name: '',
  summary: ' · summary',
  tag: ' · tag',
  docs: ' · docs',
};

/** Ctrl+K / ⌘K: jump to a page or search assets by name, summary, tag and documentation (FR-NAV-02). */
export const CommandPalette = () => {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const signedIn = useIsSignedIn();
  const debounced = useDebouncedValue(term.trim(), 200);
  const hits = useSearch(debounced, open && debounced.length >= 2);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const commands = useMemo<Command[]>(() => {
    const lower = term.trim().toLowerCase();
    const pages = NAV_ITEMS.filter((i) => !i.comingSoon && (!i.requiresAuth || signedIn))
      .filter((i) => i.label.toLowerCase().includes(lower))
      .map((i) => ({ id: `nav:${i.to}`, label: i.label, hint: 'Page', to: i.to }));
    const found = debounced.length >= 2 ? (hits.data ?? []) : [];
    return [
      ...found.map(({ asset, matchedIn }) => ({
        id: asset.uid,
        label: asset.name,
        hint: asset.type.name + MATCH_HINT[matchedIn],
        to: '/assets/$slug',
        params: { slug: asset.slug },
      })),
      ...pages,
    ];
  }, [term, debounced, hits.data, signedIn]);

  const go = (command: Command | undefined) => {
    if (!command) return;
    setOpen(false);
    setTerm('');
    navigate({ to: command.to, params: command.params });
  };

  const returnFocus = useReturnFocus(open);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent onCloseAutoFocus={returnFocus} className="top-24 translate-y-0 gap-0 p-0">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Search assets or jump to a page.</DialogDescription>
        <div className="flex items-center gap-2 border-b px-3">
          <Search className="text-muted-foreground size-4" aria-hidden />
          <input
            autoFocus
            role="combobox"
            aria-expanded
            aria-controls="command-results"
            aria-label="Search assets and pages"
            placeholder="Search names, tags, docs or pages…"
            className="h-12 flex-1 bg-transparent text-sm outline-none"
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') setActive((i) => Math.min(i + 1, commands.length - 1));
              if (e.key === 'ArrowUp') setActive((i) => Math.max(i - 1, 0));
              if (e.key === 'Enter') go(commands[active]);
            }}
          />
        </div>
        <ul id="command-results" role="listbox" className="max-h-80 overflow-y-auto p-2">
          {commands.length === 0 ? (
            <li className="text-muted-foreground p-3 text-sm">No results.</li>
          ) : (
            commands.map((c, i) => (
              <li
                key={c.id}
                role="option"
                aria-selected={i === active}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm',
                  i === active ? 'bg-accent text-accent-foreground' : null
                )}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(c)}
              >
                <FileCode2 className="text-muted-foreground size-4" aria-hidden />
                <span className="flex-1 truncate">{c.label}</span>
                <span className="text-muted-foreground text-xs">{c.hint}</span>
              </li>
            ))
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
};
