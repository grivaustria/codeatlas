// The contract between the editor shell and its code surface. The default surface is the lazy Monaco
// pane; tests pass a plain one through the `surface` prop so nothing but `@/api/client` is mocked (E3).

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export type Diagnostic = {
  path: string;
  line: number;
  column: number;
  severity: DiagnosticSeverity;
  message: string;
};

/** Actions the toolbar runs on the code surface. */
export type EditorCommands = {
  format: () => void;
  undo: () => void;
  redo: () => void;
  find: () => void;
  /** Opens `path` and moves the cursor to the position. */
  reveal: (path: string, line: number, column: number) => void;
};

/** Shortcuts the surface forwards while it has focus (it may swallow keys otherwise). */
export type ShortcutHandlers = {
  save: () => void;
  format: () => void;
  quickOpen: () => void;
  /** Ctrl+Enter: rebuild and restart the preview. */
  run: () => void;
  /** Ctrl+Shift+S: save the drafts, then create a version (asset workspaces, D-38). */
  createVersion: () => void;
};

export type EditorSurfaceProps = {
  onReady: (commands: EditorCommands | null) => void;
  onDiagnostics: (diagnostics: Diagnostic[]) => void;
  shortcuts: ShortcutHandlers;
};

/** Monaco model URI of a workspace file, so TypeScript resolves imports between files (FR-EDIT-02). */
export const WORKSPACE_ROOT = 'file:///workspace/';

export const modelUri = (path: string): string => {
  return `${WORKSPACE_ROOT}${path}`;
};
