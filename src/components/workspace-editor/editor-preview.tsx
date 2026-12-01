import type { ComponentType } from 'react';
import { inferTemplate } from '@/components/preview/preview-files';
import { PreviewPanel } from '@/components/preview/preview-panel';
import type {
  ConsoleLine,
  PreviewError,
  PreviewFrameProps,
  PreviewStatus,
} from '@/components/preview/preview-types';
import { useWorkspace } from './workspace-store';

type EditorPreviewProps = {
  runKey: number;
  /** Files as of the last Run; used when auto refresh is off. */
  ranFiles: Record<string, string>;
  frame?: ComponentType<PreviewFrameProps>;
  onConsole: (lines: ConsoleLine[]) => void;
  onStatus: (status: PreviewStatus) => void;
  onError: (error: PreviewError | null) => void;
  onBlocked: (packages: string[]) => void;
};

/** The editor's preview: the current buffers (saved or not) in the bundler's frame (FR-RUN-01/02). */
export function EditorPreview({ runKey, ranFiles, frame, ...callbacks }: EditorPreviewProps) {
  const files = useWorkspace((s) => s.files);
  const autoRefresh = useWorkspace((s) => s.settings.autoRefresh);
  const chosen = useWorkspace((s) => s.template);
  const createFile = useWorkspace((s) => s.createFile);
  const template = chosen ?? inferTemplate(Object.keys(files));

  return (
    <section aria-label="Preview" className="h-full min-h-0">
      <PreviewPanel
        sources={autoRefresh ? files : ranFiles}
        template={template}
        runKey={runKey}
        onCreateEntry={createFile}
        frame={frame}
        {...callbacks}
      />
    </section>
  );
}
