import { RotateCw } from 'lucide-react';
import { useMemo, useState, type ComponentType } from 'react';
import type { VersionFile } from '@/api/versions';
import { inferTemplate } from '@/components/preview/preview-files';
import { PreviewPanel } from '@/components/preview/preview-panel';
import type {
  ConsoleLine,
  PreviewFrameProps,
  PreviewStatus,
} from '@/components/preview/preview-types';
import { EmptyState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';

type PreviewTabProps = {
  files: VersionFile[];
  frame?: ComponentType<PreviewFrameProps>;
};

const STATUS_LABELS: Record<PreviewStatus, string> = {
  loading: 'Loading',
  running: 'Running',
  ready: 'Ready',
  timeout: 'Timed out',
  error: 'Error',
};

/**
 * A read-only live preview of the current version (FR-LIB-03, FR-RUN-01/02). It runs in the bundler's
 * separate-origin frame (D-25, D-30); the template is inferred from the files.
 */
export function PreviewTab({ files, frame }: PreviewTabProps) {
  const sources = useMemo(() => Object.fromEntries(files.map((f) => [f.path, f.content])), [files]);
  const [runKey, setRunKey] = useState(0);
  const [status, setStatus] = useState<PreviewStatus>('loading');
  const [lines, setLines] = useState<ConsoleLine[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (files.length === 0) return <EmptyState title="Nothing to preview yet" />;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 text-sm">
        <span role="status" className="text-muted-foreground">
          Preview: {STATUS_LABELS[status]}
        </span>
        <Button
          size="sm"
          variant="outline"
          className="ml-auto"
          onClick={() => setRunKey((k) => k + 1)}
        >
          <RotateCw aria-hidden /> Run again
        </Button>
      </div>
      <div className="h-[28rem] overflow-hidden rounded-lg border">
        <PreviewPanel
          sources={sources}
          template={inferTemplate(Object.keys(sources))}
          runKey={runKey}
          frame={frame}
          onConsole={setLines}
          onStatus={setStatus}
          onError={(e) => setError(e ? `${e.path ? `${e.path}: ` : ''}${e.message}` : null)}
        />
      </div>
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      <section aria-label="Console" className="rounded-lg border">
        <h2 className="border-b px-3 py-1.5 text-xs font-semibold">Console</h2>
        {lines.length === 0 ? (
          <p className="text-muted-foreground p-3 text-sm">No console output.</p>
        ) : (
          <ol className="font-mono text-xs">
            {lines.map((line) => (
              <li
                key={line.id}
                className="border-b px-3 py-0.5 whitespace-pre-wrap last:border-b-0"
              >
                <span className="sr-only">{line.level}: </span>
                {line.text}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
