import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import {
  BUMPS,
  bumpVersion,
  DEMO_VERSIONS,
  type Bump,
  type DemoVersion,
  type DiffLine,
} from './landing-data';

const LINE_CLASS: Record<DiffLine['sign'], string> = {
  '+': 'bg-success/15',
  '-': 'bg-destructive/15',
  ' ': '',
};
const LINE_LABEL: Record<DiffLine['sign'], string> = { '+': 'Added: ', '-': 'Removed: ', ' ': '' };

/**
 * How versions behave, on a sample Button's history: pick a version to see its diff, restore it as a new
 * version, or create the next one. Nothing is overwritten. Sample data, kept in this page only.
 */
export const VersionsDemo = () => {
  const [versions, setVersions] = useState<DemoVersion[]>(DEMO_VERSIONS);
  const [selectedId, setSelectedId] = useState(DEMO_VERSIONS[0].id);
  const [bump, setBump] = useState<Bump>('minor');
  const [message, setMessage] = useState('');

  const latest = versions[0];
  const selectedIndex = Math.max(
    versions.findIndex((v) => v.id === selectedId),
    0
  );
  const selected = versions[selectedIndex];
  const previous = versions[selectedIndex + 1];
  const next = bumpVersion(latest.id, bump);

  const add = (version: DemoVersion, note: string) => {
    setVersions((prev) => [version, ...prev]);
    setSelectedId(version.id);
    setMessage(note);
  };

  const restore = () => {
    const id = bumpVersion(latest.id, 'patch');
    add(
      {
        id,
        kind: 'patch',
        date: 'Just now',
        note: `Restored from ${selected.id}.`,
        diff: selected.diff,
      },
      `${selected.id} is back as ${id}. ${latest.id} stays as it was.`
    );
  };

  const create = () => {
    add(
      {
        id: next,
        kind: bump,
        date: 'Just now',
        note: 'Saved from the editor drafts.',
        diff: [{ sign: '+', text: '  // your saved changes' }],
      },
      `Version ${next} created. ${latest.id} stays as it was.`
    );
  };

  return (
    <div className="flex flex-wrap items-start gap-6">
      <ol
        aria-label="Sample Button history"
        className="flex min-w-0 flex-[1_1_280px] flex-col gap-2"
      >
        {versions.map((v, i) => (
          <li key={v.id}>
            <button
              type="button"
              aria-pressed={v.id === selected.id}
              onClick={() => {
                setSelectedId(v.id);
                setMessage('');
              }}
              className={cn(
                'bg-card focus-visible:ring-ring/50 flex w-full items-start gap-3 rounded-lg border-2 p-3 text-left outline-none focus-visible:ring-[3px]',
                v.id === selected.id ? 'border-primary' : 'border-border hover:border-primary/60'
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'mt-1.5 size-2.5 shrink-0 rounded-sm',
                  i === 0 ? 'bg-primary' : 'bg-border'
                )}
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex flex-wrap items-baseline gap-2">
                  <span className="font-mono font-medium">{v.id}</span>
                  <span className="text-muted-foreground text-xs font-medium uppercase">
                    {v.kind}
                  </span>
                  <span className="text-muted-foreground text-xs">{v.date}</span>
                  {i === 0 ? <Badge variant="muted">Latest</Badge> : null}
                </span>
                <span className="text-muted-foreground text-sm">{v.note}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-4">
        <figure className="bg-card overflow-hidden rounded-lg border">
          <figcaption className="bg-muted/40 flex flex-wrap items-center gap-2 border-b px-4 py-2 text-sm">
            <span className="font-mono">button.tsx</span>
            <span className="text-muted-foreground mr-auto">
              {previous ? `${previous.id} → ${selected.id}` : 'First version'}
            </span>
            {selected.id !== latest.id ? (
              <Button type="button" variant="outline" size="sm" className="h-10" onClick={restore}>
                Restore {selected.id}
              </Button>
            ) : null}
          </figcaption>
          <pre className="overflow-x-auto py-2 font-mono text-xs leading-relaxed">
            {selected.diff.map((line, i) => (
              <div key={i} className={cn('flex', LINE_CLASS[line.sign])}>
                <span aria-hidden className="text-muted-foreground w-8 shrink-0 text-center">
                  {line.sign}
                </span>
                <span className="sr-only">{LINE_LABEL[line.sign]}</span>
                <span className="pr-4">{line.text}</span>
              </div>
            ))}
          </pre>
        </figure>

        <div className="bg-card flex flex-wrap items-center gap-3 rounded-lg border p-4">
          <span className="text-sm font-medium">Next version</span>
          <div role="group" aria-label="Version bump" className="flex gap-1">
            {BUMPS.map((b) => (
              <Button
                key={b}
                type="button"
                variant={b === bump ? 'default' : 'outline'}
                className="h-10"
                aria-pressed={b === bump}
                onClick={() => setBump(b)}
              >
                {b}
              </Button>
            ))}
          </div>
          <span className="font-mono text-sm">
            {latest.id} → {next}
          </span>
          <Button type="button" className="ml-auto h-10" onClick={create}>
            Create version
          </Button>
        </div>
        <p role="status" className="text-info min-h-6 text-sm">
          {message}
        </p>
      </div>
    </div>
  );
};
