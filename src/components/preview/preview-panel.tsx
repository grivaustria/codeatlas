import { FilePlus, ShieldAlert } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, type ComponentType } from 'react';
import { usePreviewDependencies } from '@/api/preview';
import { ErrorState, LoadingState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import { resolveBundler } from './bundler-config';
import { buildPreview, STARTER_FILES, type PreviewTemplate } from './preview-files';
import type { ConsoleLine, PreviewError, PreviewFrameProps, PreviewStatus } from './preview-types';

// Sandpack is a separate chunk, loaded only when a preview shows (NFR-PERF-02).
const SandpackFrame = lazy(() =>
  import('./sandpack-frame').then((m) => ({ default: m.SandpackFrame }))
);

const DefaultFrame = (props: PreviewFrameProps) => {
  return (
    <Suspense fallback={<LoadingState label="Loading the preview…" />}>
      <SandpackFrame {...props} />
    </Suspense>
  );
};

const noop = () => undefined;

export type PreviewPanelProps = {
  /** Files by workspace path. Untrusted code: it only ever runs inside the bundler's frame. */
  sources: Record<string, string>;
  template: PreviewTemplate;
  runKey: number;
  /** Configuration values passed to the React preview as props (D-33). */
  props?: Record<string, unknown>;
  /** Frame width in px for a viewport preset; null or undefined = the panel's width (D-34). */
  width?: number | null;
  /** When given, a missing entry offers "Create preview file". */
  onCreateEntry?: (path: string, content: string) => void;
  onConsole?: (lines: ConsoleLine[]) => void;
  onStatus?: (status: PreviewStatus) => void;
  onError?: (error: PreviewError | null) => void;
  /** Imports that are not on the allow-list (D-28). */
  onBlocked?: (packages: string[]) => void;
  /** The frame; defaults to the lazy Sandpack frame (tests pass a plain one). */
  frame?: ComponentType<PreviewFrameProps>;
};

/** A live preview of `sources` in a separate-origin frame (FR-RUN-01/02, D-25…D-30). */
export const PreviewPanel = (props: PreviewPanelProps) => {
  const { sources, template, runKey, onCreateEntry, frame: Frame = DefaultFrame } = props;
  const { props: values, width } = props;
  const needsPackages = template !== 'static';
  const allowList = usePreviewDependencies(needsPackages ? template : undefined, needsPackages);
  const bundler = resolveBundler(import.meta.env.VITE_SANDPACK_BUNDLER_URL, window.location.origin);
  const setup = useMemo(
    () =>
      buildPreview(
        sources,
        template,
        (allowList.data ?? []).filter((d) => d.isActive),
        values
      ),
    [sources, template, allowList.data, values]
  );
  const callbacks = useRef(props);
  // Stable for the frame's lifetime: a frame may report from effects keyed on these handlers.
  const onConsole = useCallback(
    (lines: ConsoleLine[]) => (callbacks.current.onConsole ?? noop)(lines),
    []
  );
  const onStatus = useCallback(
    (status: PreviewStatus) => (callbacks.current.onStatus ?? noop)(status),
    []
  );
  const onError = useCallback(
    (error: PreviewError | null) => (callbacks.current.onError ?? noop)(error),
    []
  );
  const blockedKey = setup.blocked.join(',');

  useEffect(() => {
    callbacks.current = props;
  });

  useEffect(() => {
    (callbacks.current.onBlocked ?? noop)(blockedKey ? blockedKey.split(',') : []);
  }, [blockedKey]);

  // With no entry the frame never mounts, so it would never report a status: say there is nothing to run.
  const hasEntry = Boolean(setup.entry);
  useEffect(() => {
    if (!hasEntry) onStatus('missing');
  }, [hasEntry, onStatus]);

  if (bundler.status === 'refused')
    return (
      <div role="alert" className="text-destructive flex items-start gap-2 p-4 text-sm">
        <ShieldAlert className="size-4 shrink-0" aria-hidden />
        {bundler.reason} Previews stay off until it is fixed.
      </div>
    );
  if (needsPackages && allowList.isPending) return <LoadingState label="Loading the preview…" />;
  if (needsPackages && allowList.isError)
    return <ErrorState error={allowList.error} onRetry={() => allowList.refetch()} />;

  if (!setup.entry) {
    const starter = STARTER_FILES[template];
    return (
      <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm">
        <p>
          {template === 'static'
            ? 'Add an index.html at the root to preview this page.'
            : `Add ${starter.path} to preview: ${
                template === 'react-ts'
                  ? 'its default export is rendered.'
                  : 'it runs and its output shows in the Console.'
              }`}
        </p>
        {onCreateEntry ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onCreateEntry(starter.path, starter.content)}
          >
            <FilePlus aria-hidden /> Create {starter.path}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {setup.autoEntry ? (
        <p role="status" className="bg-muted border-b px-3 py-1.5 text-xs">
          No preview file, so this shows{' '}
          <code className="font-mono">
            {setup.autoEntry.exportName === 'default'
              ? 'the default export'
              : setup.autoEntry.exportName}
          </code>{' '}
          from <code className="font-mono">{setup.autoEntry.path}</code> with the configured props.
          Add <code className="font-mono">preview.tsx</code> to choose what renders.
        </p>
      ) : null}
      {setup.blocked.length > 0 ? (
        <p role="status" className="bg-muted border-b px-3 py-1.5 text-xs">
          Not on the preview allow-list, so not loaded: {setup.blocked.join(', ')}. The owner can
          add them in Settings → Preview packages.
        </p>
      ) : null}
      <div className="min-h-0 flex-1 overflow-x-auto">
        <div
          data-testid="preview-viewport"
          className="mx-auto h-full"
          style={width ? { width: `${width}px` } : undefined}
        >
          <Frame
            setup={setup}
            bundlerURL={bundler.url}
            runKey={runKey}
            onConsole={onConsole}
            onStatus={onStatus}
            onError={onError}
          />
        </div>
      </div>
    </div>
  );
};
