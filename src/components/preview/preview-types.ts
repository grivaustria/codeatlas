import type { PreviewSetup } from './preview-files';

// The contract between the preview panel and its frame. The default frame is the lazy Sandpack one;
// tests pass a plain one through the `frame` prop so nothing but `@/api/client` is mocked (E3).

/** `missing`: nothing to run (no preview entry and no component to render). */
export type PreviewStatus = 'loading' | 'running' | 'ready' | 'timeout' | 'error' | 'missing';

export type ConsoleLevel = 'log' | 'info' | 'warn' | 'error';

export type ConsoleLine = { id: string; level: ConsoleLevel; text: string };

/** A compile or runtime error reported by the bundler; `path` is a workspace path when known. */
export type PreviewError = { message: string; path?: string; line?: number; column?: number };

export type PreviewFrameProps = {
  setup: PreviewSetup;
  /** Undefined = Sandpack's hosted bundler (D-25). */
  bundlerURL: string | undefined;
  /** Changes when the user presses Run: the frame restarts. */
  runKey: number;
  onConsole: (lines: ConsoleLine[]) => void;
  onStatus: (status: PreviewStatus) => void;
  onError: (error: PreviewError | null) => void;
};
