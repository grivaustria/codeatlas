import { useEffect } from 'react';
import type { EditorSurfaceProps } from '@/components/workspace-editor/editor-surface';
import { useWorkspace } from '@/components/workspace-editor/workspace-store';
import { surfaceCommands } from './surface-commands';

/**
 * A textarea stand-in for Monaco (which needs a real browser). It is passed through the editor's
 * `surface` prop, so the shell, store and toolbar run for real and only `@/api/client` is mocked (E3).
 */
export const PlainSurface = ({ onReady, onDiagnostics }: EditorSurfaceProps) => {
  const activePath = useWorkspace((s) => s.activePath);
  const content = useWorkspace((s) => (s.activePath ? s.files[s.activePath] : ''));
  const setContent = useWorkspace((s) => s.setContent);

  useEffect(() => {
    onReady(surfaceCommands);
    onDiagnostics([
      {
        path: 'src/format-bytes.ts',
        line: 3,
        column: 7,
        severity: 'error',
        message: 'Type error here.',
      },
    ]);
    return () => onReady(null);
  }, [onReady, onDiagnostics]);

  if (!activePath) return <p>No file open.</p>;
  return (
    <textarea
      aria-label={`Code of ${activePath}`}
      value={content}
      onChange={(event) => setContent(activePath, event.target.value)}
    />
  );
};
