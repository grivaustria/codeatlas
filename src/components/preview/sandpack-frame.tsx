import {
  SandpackPreview,
  SandpackProvider,
  useSandpack,
  useSandpackConsole,
} from '@codesandbox/sandpack-react';
import { useEffect, useRef, useState } from 'react';
import { consoleText } from './console-format';
import type { ConsoleLevel, ConsoleLine, PreviewFrameProps, PreviewStatus } from './preview-types';

// Loaded only when a preview shows (NFR-PERF-02). The preview runs inside Sandpack's iframe on the
// bundler's origin (D-25, D-26); this component hands it the files and nothing else (D-30).

const LEVELS: Record<string, ConsoleLevel> = {
  log: 'log',
  info: 'info',
  debug: 'log',
  warn: 'warn',
  error: 'error',
};

const STATUS: Record<string, PreviewStatus> = {
  initial: 'loading',
  idle: 'loading',
  running: 'running',
  timeout: 'timeout',
  done: 'ready',
};

type ReporterProps = Pick<PreviewFrameProps, 'runKey' | 'onConsole' | 'onStatus' | 'onError'>;

/** Forwards Sandpack's console, status and errors to the host, and restarts on Run. */
const Reporter = ({ runKey, onConsole, onStatus, onError }: ReporterProps) => {
  const { sandpack, listen } = useSandpack();
  // Sandpack's `status` stays "running" once the app runs; the bundler's `done` message is what says the
  // preview has finished compiling and is showing.
  const [compiled, setCompiled] = useState(false);
  const { logs } = useSandpackConsole({ resetOnPreviewRestart: true, maxMessageCount: 200 });
  const callbacks = useRef({ onConsole, onStatus, onError });
  const firstRun = useRef(runKey);
  const { error, status, runSandpack } = sandpack;

  useEffect(() => {
    callbacks.current = { onConsole, onStatus, onError };
  });

  useEffect(() => {
    const lines: ConsoleLine[] = logs
      .filter((entry) => entry.method !== 'clear')
      .map((entry) => ({
        id: entry.id,
        level: LEVELS[entry.method] ?? 'log',
        text: consoleText(entry.data),
      }));
    callbacks.current.onConsole(lines);
  }, [logs]);

  useEffect(
    () =>
      listen((message) => {
        if (message.type === 'start') setCompiled(false);
        if (message.type === 'done') setCompiled(true);
      }),
    [listen]
  );

  useEffect(() => {
    const running = STATUS[status] ?? 'loading';
    callbacks.current.onStatus(
      error ? 'error' : compiled && running === 'running' ? 'ready' : running
    );
    callbacks.current.onError(
      error
        ? {
            message: error.message,
            path: error.path?.replace(/^\//, ''),
            line: error.line,
            column: error.column,
          }
        : null
    );
  }, [error, status, compiled]);

  useEffect(() => {
    if (runKey !== firstRun.current) void runSandpack();
  }, [runKey, runSandpack]);

  return null;
};

export const SandpackFrame = ({
  setup,
  bundlerURL,
  runKey,
  onConsole,
  onStatus,
  onError,
}: PreviewFrameProps) => {
  return (
    <SandpackProvider
      template={setup.template}
      files={setup.files}
      customSetup={{ dependencies: setup.dependencies, entry: setup.entry ?? undefined }}
      options={{
        bundlerURL,
        autorun: true,
        autoReload: true,
        recompileMode: 'delayed',
        recompileDelay: 500,
        initMode: 'immediate',
      }}
      // Inline, not `h-full`: Sandpack's wrapper sets `all: initial` in unlayered CSS, which beats Tailwind's
      // layered utilities and left the frame at its 160 px minimum.
      style={{ height: '100%' }}
    >
      <SandpackPreview
        className="h-full"
        style={{ height: '100%' }}
        showOpenInCodeSandbox={false}
        showOpenNewtab={false}
        showRefreshButton={false}
        showSandpackErrorOverlay
      />
      <Reporter runKey={runKey} onConsole={onConsole} onStatus={onStatus} onError={onError} />
    </SandpackProvider>
  );
};
