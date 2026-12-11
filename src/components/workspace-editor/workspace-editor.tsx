import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import type { PanelImperativeHandle } from 'react-resizable-panels';
import { useStore } from 'zustand';
import { serverRuntime } from '@/utils/server-runtime';
import type { VersionDetail, VersionProperty } from '@/api/versions';
import type {
  Workspace,
  WorkspaceSaveInput,
  WorkspaceSessionInput,
  WorkspaceVersionInput,
} from '@/api/workspaces';
import { SaveVersionDialog } from '@/components/shared/save-version-dialog';
import { LoadingState } from '@/components/shared/state-views';
import type { PreviewTemplate } from '@/components/preview/preview-files';
import type {
  ConsoleLine,
  PreviewError,
  PreviewFrameProps,
  PreviewStatus,
} from '@/components/preview/preview-types';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { BottomPanel } from './bottom-panel';
import type { Diagnostic, EditorCommands, EditorSurfaceProps } from './editor-surface';
import { EditorPreview } from './editor-preview';
import { EditorTabs } from './editor-tabs';
import { EditorToolbar, type PanelId } from './editor-toolbar';
import { FileTree } from './explorer/file-tree';
import {
  COLUMN_IDS,
  DEFAULT_COLUMNS,
  DEFAULT_ROWS,
  isCollapsed,
  restoreLayout,
  ROW_IDS,
} from './panel-layout';
import { QuickOpenDialog } from './quick-open-dialog';
import type { ServerRunControls } from './run-output';
import { useEditorShortcuts } from './use-editor-shortcuts';
import {
  createWorkspaceStore,
  isWorkspaceDirty,
  toSaveInput,
  toSessionInput,
  WorkspaceStoreContext,
} from './workspace-store';

// Monaco is a separate chunk loaded only when an editor opens (NFR-PERF-02, D-18).
const MonacoPane = lazy(() =>
  import('./monaco/monaco-pane').then((m) => ({ default: m.MonacoPane }))
);

const SESSION_DEBOUNCE_MS = 1500;

const MonacoSurface = (props: EditorSurfaceProps) => {
  return (
    <Suspense fallback={<LoadingState label="Loading the editor…" />}>
      <MonacoPane {...props} />
    </Suspense>
  );
};

export type WorkspaceEditorProps = {
  /** Key the editor by `workspace.uid`: the store is created once from it. */
  workspace: Workspace;
  /** Saves the drafts; resolves with the stored workspace, rejects on failure (the caller shows it). */
  onSave: (input: WorkspaceSaveInput) => Promise<Workspace>;
  /** UI state, already debounced here (D-21). */
  onSessionChange: (input: WorkspaceSessionInput) => void;
  /** Creates a version from the saved drafts (D-38); absent for scratch projects. */
  onCreateVersion?: (input: WorkspaceVersionInput) => Promise<VersionDetail>;
  /** Downloads the saved files as a ZIP (D-46); the editor saves unsaved drafts first. Rejects on failure. */
  onExportZip?: () => Promise<unknown>;
  /** Server-side runs (D-47): Run sends C#, Python and SQL projects to the worker instead of the preview. */
  serverRun?: ServerRunControls;
  /** Discards the drafts on the server; resolves with the fresh workspace. Absent for scratch (no Reset). */
  onReset?: () => Promise<Workspace>;
  onDirtyChange?: (dirty: boolean) => void;
  /** Shown above the toolbar (stale-version or error notices). */
  banner?: ReactNode;
  /** The code surface; defaults to the lazy Monaco pane (tests pass a plain one). */
  surface?: ComponentType<EditorSurfaceProps>;
  /** Saves the preview template (D-26); null = infer from the files. */
  onTemplateChange: (template: PreviewTemplate | null) => Promise<unknown>;
  /** The preview frame; defaults to the lazy Sandpack frame (tests pass a plain one). */
  previewFrame?: ComponentType<PreviewFrameProps>;
  /** The base version's properties: controls in the preview's Props panel (D-33). */
  properties?: VersionProperty[];
};

/** Preview errors and blocked packages as problems, next to the editor's diagnostics. */
const previewProblems = (error: PreviewError | null, blocked: string[]): Diagnostic[] => {
  const notListed = blocked.map((name) => ({
    path: '(preview)',
    line: 1,
    column: 1,
    severity: 'warning' as const,
    message: `'${name}' is not on the preview allow-list, so the preview cannot load it.`,
  }));
  if (!error) return notListed;
  const failed = {
    path: error.path ?? '(preview)',
    line: error.line ?? 1,
    column: error.column ?? 1,
    severity: 'error' as const,
    message: error.message,
  };
  return [failed, ...notListed];
};

/**
 * The reusable multi-file editor (FR-EDIT-01…04, FR-RUN-01…03): explorer, tabs and code surface, a live
 * preview and a problems/console panel, in resizable panels whose layout is restored from the server.
 */
export const WorkspaceEditor = (props: WorkspaceEditorProps) => {
  const {
    workspace,
    onDirtyChange,
    banner,
    surface: Surface = MonacoSurface,
    previewFrame,
    properties,
  } = props;
  const [store] = useState(() => createWorkspaceStore(workspace));
  const layout = useStore(store, (s) => s.layout);
  const setLayout = useStore(store, (s) => s.setLayout);
  const dirty = useStore(store, isWorkspaceDirty);
  const [saving, setSaving] = useState(false);
  const [refusedRuns, setRefusedRuns] = useState(0);
  const [commands, setCommands] = useState<EditorCommands | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [quickOpen, setQuickOpen] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [ranFiles, setRanFiles] = useState(() => store.getState().files);
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>([]);
  const [status, setStatus] = useState<PreviewStatus>('loading');
  const [previewError, setPreviewError] = useState<PreviewError | null>(null);
  const [blocked, setBlocked] = useState<string[]>([]);
  const callbacks = useRef(props);
  const explorerRef = useRef<PanelImperativeHandle | null>(null);
  const previewRef = useRef<PanelImperativeHandle | null>(null);
  const bottomRef = useRef<PanelImperativeHandle | null>(null);
  const [initialColumns] = useState(() =>
    restoreLayout(layout.columns, COLUMN_IDS, DEFAULT_COLUMNS)
  );
  const [initialRows] = useState(() => restoreLayout(layout.rows, ROW_IDS, DEFAULT_ROWS));

  useEffect(() => {
    callbacks.current = props;
  });

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  // Session sync: tabs, active file, layout and settings, debounced; the last change is sent on leave.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let last = JSON.stringify(toSessionInput(store.getState()));
    const flush = () => {
      clearTimeout(timer);
      timer = undefined;
      const input = toSessionInput(store.getState());
      const text = JSON.stringify(input);
      if (text === last) return;
      last = text;
      callbacks.current.onSessionChange(input);
    };
    const unsubscribe = store.subscribe((s, prev) => {
      const changed =
        s.openTabs !== prev.openTabs ||
        s.activePath !== prev.activePath ||
        s.layout !== prev.layout ||
        s.settings !== prev.settings ||
        s.saved !== prev.saved;
      if (!changed) return;
      clearTimeout(timer);
      timer = setTimeout(flush, SESSION_DEBOUNCE_MS);
    });
    return () => {
      unsubscribe();
      if (timer) flush();
    };
  }, [store]);

  /** Saves the drafts; resolves true when nothing is left unsaved. */
  const save = useCallback(async () => {
    const state = store.getState();
    if (!isWorkspaceDirty(state)) return true;
    if (saving) return false;
    setSaving(true);
    try {
      store.getState().markSaved(await callbacks.current.onSave(toSaveInput(state)));
      return true;
    } catch {
      // The caller shows the error (banner); the buffers stay dirty.
      return false;
    } finally {
      setSaving(false);
    }
  }, [store, saving]);

  const [versionOpen, setVersionOpen] = useState(false);
  const [createdVersion, setCreatedVersion] = useState<string | null>(null);
  // Create version works on the saved drafts (D-38): save first, then ask for the bump and description.
  const startVersion = useCallback(async () => {
    if (!callbacks.current.onCreateVersion) return;
    if (await save()) setVersionOpen(true);
  }, [save]);

  // The export holds saved files only, so unsaved drafts are saved first (as for Create version).
  const exportZip = useCallback(async () => {
    const onExportZip = callbacks.current.onExportZip;
    if (!onExportZip || !(await save())) return;
    try {
      await onExportZip();
    } catch {
      // The caller shows the error.
    }
  }, [save]);

  const reset = useCallback(async () => {
    const onReset = callbacks.current.onReset;
    if (!onReset) return;
    try {
      store.getState().load(await onReset());
    } catch {
      // The caller shows the error.
    }
  }, [store]);

  // Server-side run (D-47): the worker runs the saved files, so save first, then queue and show the Run tab.
  const runOnServer = useCallback(async () => {
    const serverRun = callbacks.current.serverRun;
    if (!serverRun) return;
    // Runs off on this deployment (D-58): open the Run tab, which says why, and queue nothing.
    if (serverRun.disabledReason) {
      if (bottomRef.current?.isCollapsed()) bottomRef.current.expand();
      setRefusedRuns((count) => count + 1);
      return;
    }
    if (!(await save())) return;
    if (bottomRef.current?.isCollapsed()) bottomRef.current.expand();
    await serverRun.onStart().catch(() => undefined);
  }, [save]);

  // Run: C#, Python and SQL go to the worker; everything else shows the current buffers in the preview
  // (also when auto refresh is off) and restarts the frame.
  const run = useCallback(() => {
    const files = store.getState().files;
    if (callbacks.current.serverRun && serverRuntime(Object.keys(files))) {
      void runOnServer();
      return;
    }
    setRanFiles(files);
    setRunKey((key) => key + 1);
  }, [store, runOnServer]);

  const changeTemplate = (template: PreviewTemplate | null) => {
    store.getState().setTemplate(template);
    callbacks.current.onTemplateChange(template).catch(() => undefined);
  };

  const shortcuts = useMemo(
    () => ({
      save: () => void save(),
      format: () => commands?.format(),
      quickOpen: () => setQuickOpen(true),
      run,
      createVersion: () => void startVersion(),
    }),
    [save, commands, run, startVersion]
  );
  const problems = [...diagnostics, ...previewProblems(previewError, blocked)];
  const revealProblem = (d: Diagnostic) => {
    if (d.path in store.getState().files) commands?.reveal(d.path, d.line, d.column);
  };
  const onKeyDown = useEditorShortcuts(shortcuts);

  const panels: Record<PanelId, boolean> = {
    explorer: !isCollapsed(layout.columns ?? initialColumns, 'explorer'),
    preview: !isCollapsed(layout.columns ?? initialColumns, 'preview'),
    bottom: !isCollapsed(layout.rows ?? initialRows, 'bottom'),
  };
  const togglePanel = (id: PanelId) => {
    const refs = { explorer: explorerRef, preview: previewRef, bottom: bottomRef };
    const panel = refs[id].current;
    if (!panel) return;
    if (panel.isCollapsed()) panel.expand();
    else panel.collapse();
  };

  return (
    <WorkspaceStoreContext.Provider value={store}>
      <div
        className="bg-background flex h-full min-h-0 flex-col rounded-md border"
        onKeyDown={onKeyDown}
      >
        {banner}
        {createdVersion ? (
          <p role="status" className="bg-muted border-b px-3 py-1.5 text-sm">
            Version {createdVersion} created. Saved versions never change.
          </p>
        ) : null}
        <EditorToolbar
          dirty={dirty}
          saving={saving}
          commands={commands}
          panels={panels}
          onSave={() => void save()}
          onTogglePanel={togglePanel}
          onReset={workspace.kind === 'scratch' ? undefined : () => void reset()}
          onCreateVersion={props.onCreateVersion ? () => void startVersion() : undefined}
          onDownloadZip={props.onExportZip ? () => void exportZip() : undefined}
          baseVersion={workspace.baseVersion}
          onRun={run}
          onTemplateChange={changeTemplate}
        />
        <ResizablePanelGroup
          orientation="vertical"
          defaultLayout={initialRows}
          onLayoutChange={(rows) => setLayout({ rows })}
          className="min-h-0 flex-1"
        >
          <ResizablePanel id="main" minSize="20">
            <ResizablePanelGroup
              orientation="horizontal"
              defaultLayout={initialColumns}
              onLayoutChange={(columns) => setLayout({ columns })}
            >
              <ResizablePanel
                id="explorer"
                collapsible
                collapsedSize={0}
                minSize="12"
                panelRef={explorerRef}
              >
                <FileTree />
              </ResizablePanel>
              <ResizableHandle orientation="horizontal" />
              <ResizablePanel id="editor" minSize="25">
                <section aria-label="Code" className="flex h-full min-h-0 flex-col">
                  <EditorTabs />
                  <div className="min-h-0 flex-1">
                    <Surface
                      onReady={setCommands}
                      onDiagnostics={setDiagnostics}
                      shortcuts={shortcuts}
                    />
                  </div>
                </section>
              </ResizablePanel>
              <ResizableHandle orientation="horizontal" />
              <ResizablePanel
                id="preview"
                collapsible
                collapsedSize={0}
                minSize="15"
                panelRef={previewRef}
              >
                <EditorPreview
                  runKey={runKey}
                  ranFiles={ranFiles}
                  properties={properties}
                  frame={previewFrame}
                  onConsole={setConsoleLines}
                  onStatus={setStatus}
                  onError={setPreviewError}
                  onBlocked={setBlocked}
                />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
          <ResizableHandle orientation="vertical" />
          <ResizablePanel
            id="bottom"
            collapsible
            collapsedSize={0}
            minSize="10"
            panelRef={bottomRef}
          >
            <BottomPanel
              problems={problems}
              console={consoleLines}
              status={status}
              onSelectProblem={revealProblem}
              serverRun={props.serverRun}
              refusedRuns={refusedRuns}
            />
          </ResizablePanel>
        </ResizablePanelGroup>
        <QuickOpenDialog open={quickOpen} onOpenChange={setQuickOpen} />
      </div>
      {props.onCreateVersion ? (
        <SaveVersionDialog
          open={versionOpen}
          onOpenChange={setVersionOpen}
          baseVersion={workspace.baseVersion}
          title="Create a version"
          intro="Your saved files become the next version; documentation, examples, dependencies and properties carry over from the current one."
          confirmLabel="Create version"
          onSubmit={(choice) =>
            callbacks.current.onCreateVersion!({ ...choice, revision: store.getState().revision })
          }
          onSaved={(version) => {
            setVersionOpen(false);
            setCreatedVersion(version.version);
          }}
        />
      ) : null}
    </WorkspaceStoreContext.Provider>
  );
};
