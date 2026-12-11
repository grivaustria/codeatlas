import { DiffEditor } from '@monaco-editor/react';
import { LoadingState } from '@/components/shared/state-views';
import { configureMonaco } from '@/components/workspace-editor/monaco/monaco-setup';
import { useDocumentDark } from '@/hooks/use-document-dark';
import { languageFromPath } from '@/utils/language-map';
import type { DiffViewProps } from './diff-view-types';

// Loaded only by the compare page (NFR-PERF-02); Monaco comes from the local bundle (D-18).
configureMonaco();

/**
 * Read-only side-by-side (or inline) diff of one entry (FR-VER-03, D-42). Models live under
 * `file:///diff/…` so they never collide with an open workspace's `file:///workspace/…` models.
 */
export const MonacoDiff = ({ path, original, modified, inline }: DiffViewProps) => {
  const dark = useDocumentDark();
  return (
    <DiffEditor
      original={original}
      modified={modified}
      language={languageFromPath(path)}
      originalModelPath={`file:///diff/from/${path}`}
      modifiedModelPath={`file:///diff/to/${path}`}
      theme={dark ? 'vs-dark' : 'vs'}
      loading={<LoadingState label="Loading the diff…" />}
      options={{
        readOnly: true,
        originalEditable: false,
        renderSideBySide: !inline,
        automaticLayout: true,
        scrollBeyondLastLine: false,
        renderValidationDecorations: 'off',
        minimap: { enabled: false },
      }}
    />
  );
};
