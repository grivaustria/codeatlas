import Editor, { type OnMount } from '@monaco-editor/react';
import { useEffect, useRef } from 'react';
import { LoadingState } from '@/components/shared/state-views';
import { useDocumentDark } from '@/hooks/use-document-dark';
import { languageFromPath } from '@/utils/language-map';
import {
  modelUri,
  WORKSPACE_ROOT,
  type Diagnostic,
  type DiagnosticSeverity,
  type EditorSurfaceProps,
} from '../editor-surface';
import { useWorkspace } from '../workspace-store';
import { configureMonaco } from './monaco-setup';

const monaco = configureMonaco();
type CodeEditor = Parameters<OnMount>[0];

const uriOf = (path: string) => monaco.Uri.parse(modelUri(path));
const isWorkspaceModel = (uri: { toString: () => string }) =>
  uri.toString().startsWith(WORKSPACE_ROOT);

const severityOf = (value: number): DiagnosticSeverity => {
  if (value >= monaco.MarkerSeverity.Error) return 'error';
  if (value >= monaco.MarkerSeverity.Warning) return 'warning';
  return 'info';
};

const readDiagnostics = (): Diagnostic[] => {
  return monaco.editor
    .getModelMarkers({})
    .filter((m) => isWorkspaceModel(m.resource))
    .map((m) => ({
      path: m.resource.path.replace(/^\/workspace\//, ''),
      line: m.startLineNumber,
      column: m.startColumn,
      severity: severityOf(m.severity),
      message: m.message,
    }));
};

/**
 * The Monaco code surface (FR-EDIT-02). Every workspace file is a model at `file:///workspace/<path>`,
 * so imports between files resolve and TypeScript reports diagnostics for all of them. The code is
 * only edited and type-checked here; it runs only in the preview frame on the bundler's origin.
 */
export const MonacoPane = ({ onReady, onDiagnostics, shortcuts }: EditorSurfaceProps) => {
  const files = useWorkspace((s) => s.files);
  const activePath = useWorkspace((s) => s.activePath);
  const settings = useWorkspace((s) => s.settings);
  const setContent = useWorkspace((s) => s.setContent);
  const openFile = useWorkspace((s) => s.openFile);
  const dark = useDocumentDark();
  const editorRef = useRef<CodeEditor | null>(null);
  const previous = useRef<Record<string, string>>({});
  const handlers = useRef({ shortcuts, onReady, onDiagnostics, openFile });

  useEffect(() => {
    handlers.current = { shortcuts, onReady, onDiagnostics, openFile };
  });

  // Keep one model per file: create new ones, dispose removed ones, and push outside changes
  // (load, reset) into existing models. Edits typed in Monaco already match and are skipped.
  useEffect(() => {
    const wanted = new Set(Object.keys(files).map((p) => uriOf(p).toString()));
    monaco.editor
      .getModels()
      .filter((m) => isWorkspaceModel(m.uri) && !wanted.has(m.uri.toString()))
      .forEach((m) => m.dispose());
    for (const [path, content] of Object.entries(files)) {
      const model = monaco.editor.getModel(uriOf(path));
      if (!model) monaco.editor.createModel(content, languageFromPath(path), uriOf(path));
      else if (previous.current[path] !== content && model.getValue() !== content)
        model.setValue(content);
    }
    previous.current = files;
  }, [files]);

  useEffect(() => {
    const publish = () => handlers.current.onDiagnostics(readDiagnostics());
    const subscription = monaco.editor.onDidChangeMarkers(publish);
    publish();
    return () => {
      subscription.dispose();
      handlers.current.onReady(null);
      // Models belong to this editor instance; the next workspace starts clean.
      monaco.editor
        .getModels()
        .filter((m) => isWorkspaceModel(m.uri))
        .forEach((m) => m.dispose());
    };
  }, []);

  // No file open: the Monaco instance unmounts, so the toolbar commands go with it.
  useEffect(() => {
    if (!activePath) handlers.current.onReady(null);
  }, [activePath]);

  const onMount: OnMount = (editor) => {
    editorRef.current = editor;
    const { KeyMod, KeyCode } = monaco;
    editor.addCommand(KeyMod.CtrlCmd | KeyCode.KeyS, () => handlers.current.shortcuts.save());
    editor.addCommand(KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.KeyS, () =>
      handlers.current.shortcuts.createVersion()
    );
    editor.addCommand(KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.KeyF, () =>
      handlers.current.shortcuts.format()
    );
    editor.addCommand(KeyMod.CtrlCmd | KeyCode.KeyP, () => handlers.current.shortcuts.quickOpen());
    // Run: replaces Monaco's own Ctrl+Enter action (insert line below).
    editor.addCommand(KeyMod.CtrlCmd | KeyCode.Enter, () => handlers.current.shortcuts.run());

    handlers.current.onReady({
      format: () => void editor.getAction('editor.action.formatDocument')?.run(),
      undo: () => editor.trigger('toolbar', 'undo', null),
      redo: () => editor.trigger('toolbar', 'redo', null),
      find: () => void editor.getAction('actions.find')?.run(),
      reveal: (path, line, column) => {
        handlers.current.openFile(path);
        requestAnimationFrame(() => {
          editor.setPosition({ lineNumber: line, column });
          editor.revealLineInCenter(line);
          editor.focus();
        });
      },
    });
  };

  if (!activePath) {
    return (
      <div className="text-muted-foreground flex h-full items-center justify-center p-6 text-sm">
        Open a file from the explorer, or press Ctrl+P.
      </div>
    );
  }

  return (
    <Editor
      path={modelUri(activePath)}
      defaultValue={files[activePath]}
      defaultLanguage={languageFromPath(activePath)}
      // Models are owned by this pane (one per file), not by the wrapper.
      keepCurrentModel
      theme={dark ? 'vs-dark' : 'vs'}
      loading={<LoadingState label="Loading the editor…" />}
      onMount={onMount}
      onChange={(value) => setContent(activePath, value ?? '')}
      options={{
        // Screen readers hear which file the code belongs to (Monaco's default is a generic "Editor content").
        ariaLabel: `Code of ${activePath}`,
        automaticLayout: true,
        fixedOverflowWidgets: true,
        fontSize: settings.fontSize,
        tabSize: settings.tabSize,
        wordWrap: settings.wordWrap ? 'on' : 'off',
        minimap: { enabled: settings.minimap },
        scrollBeyondLastLine: false,
      }}
    />
  );
};
