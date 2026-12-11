import { SlidersHorizontal } from 'lucide-react';
import { useState, type ComponentType } from 'react';
import type { VersionProperty } from '@/api/versions';
import { ConfigPanel } from '@/components/configuration/config-panel';
import type { PropValues } from '@/components/configuration/property-kinds';
import { ViewportBar } from '@/components/configuration/viewport-bar';
import { viewportWidth, type ViewportId } from '@/components/configuration/viewports';
import { inferTemplate } from '@/components/preview/preview-files';
import { PreviewPanel } from '@/components/preview/preview-panel';
import type {
  ConsoleLine,
  PreviewError,
  PreviewFrameProps,
  PreviewStatus,
} from '@/components/preview/preview-types';
import { Button } from '@/components/ui/button';
import { useWorkspace } from './workspace-store';

type EditorPreviewProps = {
  runKey: number;
  /** Files as of the last Run; used when auto refresh is off. */
  ranFiles: Record<string, string>;
  /** The base version's properties (asset workspaces); empty for scratch projects. */
  properties?: VersionProperty[];
  frame?: ComponentType<PreviewFrameProps>;
  onConsole: (lines: ConsoleLine[]) => void;
  onStatus: (status: PreviewStatus) => void;
  onError: (error: PreviewError | null) => void;
  onBlocked: (packages: string[]) => void;
};

/**
 * The editor's preview: the current buffers (saved or not) in the bundler's frame (FR-RUN-01/02), with
 * viewport presets (FR-RUN-05) and, when the base version has properties, a Props panel (D-33).
 */
export const EditorPreview = (props: EditorPreviewProps) => {
  const { runKey, ranFiles, properties = [], frame, ...callbacks } = props;
  const files = useWorkspace((s) => s.files);
  const autoRefresh = useWorkspace((s) => s.settings.autoRefresh);
  const chosen = useWorkspace((s) => s.template);
  const createFile = useWorkspace((s) => s.createFile);
  const template = chosen ?? inferTemplate(Object.keys(files));
  const [viewport, setViewport] = useState<ViewportId>('full');
  const [showProps, setShowProps] = useState(true);
  const [values, setValues] = useState<PropValues | undefined>(undefined);
  const configurable = properties.length > 0 && template === 'react-ts';

  return (
    <section aria-label="Preview" className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 overflow-x-auto border-b px-2 py-1">
        <ViewportBar value={viewport} onChange={setViewport} />
        {configurable ? (
          <Button
            size="sm"
            variant={showProps ? 'secondary' : 'ghost'}
            className="ml-auto"
            aria-pressed={showProps}
            onClick={() => setShowProps((v) => !v)}
          >
            <SlidersHorizontal aria-hidden /> Props
          </Button>
        ) : null}
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          <PreviewPanel
            sources={autoRefresh ? files : ranFiles}
            template={template}
            runKey={runKey}
            props={configurable ? values : undefined}
            width={viewportWidth(viewport)}
            onCreateEntry={createFile}
            frame={frame}
            {...callbacks}
          />
        </div>
        {configurable && showProps ? (
          <div className="w-64 shrink-0 overflow-y-auto border-l p-3">
            <ConfigPanel properties={properties} onChange={setValues} />
          </div>
        ) : null}
      </div>
    </section>
  );
};
