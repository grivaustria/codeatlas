import { RotateCw } from 'lucide-react';
import { useMemo, useState, type ComponentType } from 'react';
import type { VersionFile, VersionProperty } from '@/api/versions';
import { ConfigPanel } from '@/components/configuration/config-panel';
import type { PropValues } from '@/components/configuration/property-kinds';
import { ViewportBar } from '@/components/configuration/viewport-bar';
import { viewportWidth, type ViewportId } from '@/components/configuration/viewports';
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
  properties?: VersionProperty[];
  /** For the configuration export (D-37). */
  source?: { asset: string; version: string; name: string };
  frame?: ComponentType<PreviewFrameProps>;
};

const STATUS_LABELS: Record<PreviewStatus, string> = {
  loading: 'Loading',
  running: 'Running',
  ready: 'Ready',
  timeout: 'Timed out',
  error: 'Error',
  missing: 'Nothing to preview',
};

const ConsoleView = ({ lines }: { lines: ConsoleLine[] }) => {
  return (
    <section aria-label="Console" className="rounded-lg border">
      <h2 className="border-b px-3 py-1.5 text-xs font-semibold">Console</h2>
      {lines.length === 0 ? (
        <p className="text-muted-foreground p-3 text-sm">No console output.</p>
      ) : (
        <ol className="font-mono text-xs">
          {lines.map((line) => (
            <li key={line.id} className="border-b px-3 py-0.5 whitespace-pre-wrap last:border-b-0">
              <span className="sr-only">{line.level}: </span>
              {line.text}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

/**
 * A read-only live preview of the current version (FR-LIB-03, FR-RUN-01/02/05). It runs in the bundler's
 * separate-origin frame (D-25, D-30); the template is inferred from the files. When the version has
 * properties, a configuration panel feeds them to the preview as props (D-33).
 */
export const PreviewTab = ({ files, properties = [], source, frame }: PreviewTabProps) => {
  const sources = useMemo(() => Object.fromEntries(files.map((f) => [f.path, f.content])), [files]);
  const [runKey, setRunKey] = useState(0);
  const [status, setStatus] = useState<PreviewStatus>('loading');
  const [lines, setLines] = useState<ConsoleLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [viewport, setViewport] = useState<ViewportId>('full');
  const [values, setValues] = useState<PropValues | undefined>(undefined);

  if (files.length === 0) return <EmptyState title="Nothing to preview yet" />;
  const configurable = properties.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span role="status" className="text-muted-foreground">
          Preview: {STATUS_LABELS[status]}
        </span>
        <ViewportBar value={viewport} onChange={setViewport} />
        <Button
          size="sm"
          variant="outline"
          className="ml-auto"
          onClick={() => setRunKey((k) => k + 1)}
        >
          <RotateCw aria-hidden /> Run again
        </Button>
      </div>
      <div className={configurable ? 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]' : ''}>
        <div className="h-112 overflow-hidden rounded-lg border">
          <PreviewPanel
            sources={sources}
            template={inferTemplate(Object.keys(sources))}
            runKey={runKey}
            props={values}
            width={viewportWidth(viewport)}
            frame={frame}
            onConsole={setLines}
            onStatus={setStatus}
            onError={(e) => setError(e ? `${e.path ? `${e.path}: ` : ''}${e.message}` : null)}
          />
        </div>
        {configurable ? (
          <div className="rounded-lg border p-4">
            <ConfigPanel properties={properties} onChange={setValues} source={source} />
          </div>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      <ConsoleView lines={lines} />
    </div>
  );
};
