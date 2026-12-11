import { createContext, useContext } from 'react';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type {
  EditorSettings,
  Workspace,
  WorkspaceLayout,
  WorkspaceSaveInput,
  WorkspaceSessionInput,
} from '@/api/workspaces';
import { allFolders, ancestors, isWithin, movePath, parentOf } from '@/utils/workspace-tree';

// One store per editor instance (frontend.md: the editor's single client store). Buffers live in memory
// only; drafts are saved to the server and tabs/layout are restored from it (no browser storage).

export const DEFAULT_SETTINGS: EditorSettings = {
  fontSize: 14,
  tabSize: 2,
  wordWrap: false,
  minimap: false,
  autoRefresh: true,
};

const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback;

/** Settings from the server are untrusted JSON: keep known keys, in range. */
export const normalizeSettings = (
  raw: Partial<EditorSettings> | null | undefined
): EditorSettings => {
  return {
    fontSize: clamp(raw?.fontSize, 10, 28, DEFAULT_SETTINGS.fontSize),
    tabSize: clamp(raw?.tabSize, 1, 8, DEFAULT_SETTINGS.tabSize),
    wordWrap: typeof raw?.wordWrap === 'boolean' ? raw.wordWrap : DEFAULT_SETTINGS.wordWrap,
    minimap: typeof raw?.minimap === 'boolean' ? raw.minimap : DEFAULT_SETTINGS.minimap,
    autoRefresh:
      typeof raw?.autoRefresh === 'boolean' ? raw.autoRefresh : DEFAULT_SETTINGS.autoRefresh,
  };
};

export type WorkspaceState = {
  /** Current buffers by path. */
  files: Record<string, string>;
  /** Content as last saved on the server, by path. */
  saved: Record<string, string>;
  /** Empty folders only (D-23). */
  folders: string[];
  savedFolders: string[];
  revision: number;
  openTabs: string[];
  activePath: string | null;
  layout: WorkspaceLayout;
  settings: EditorSettings;
  /** The preview template the owner chose (D-26); null = inferred from the files. */
  template: Workspace['template'];
  load: (workspace: Workspace) => void;
  markSaved: (workspace: Workspace) => void;
  setContent: (path: string, content: string) => void;
  createFile: (path: string, content?: string) => void;
  createFolder: (path: string) => void;
  rename: (from: string, to: string) => void;
  remove: (path: string) => void;
  openFile: (path: string) => void;
  closeTab: (path: string) => void;
  setLayout: (layout: WorkspaceLayout) => void;
  setSettings: (settings: Partial<EditorSettings>) => void;
  setTemplate: (template: Workspace['template']) => void;
};

type Data = Pick<WorkspaceState, 'files' | 'folders' | 'openTabs' | 'activePath'>;

/** Keeps only folders that would otherwise vanish (nothing below them), as the server does. */
const pruneFolders = (files: Record<string, string>, folders: readonly string[]): string[] => {
  const occupied = allFolders(Object.keys(files), []);
  folders.forEach((f) => ancestors(f).forEach((a) => occupied.add(a)));
  return [...new Set(folders)].filter((f) => !occupied.has(f)).sort();
};

/** After a delete, keeps the parent folder visible when it became empty (as an IDE does). */
const keepParent = (data: Data, removed: string): string[] => {
  const parent = parentOf(removed);
  return parent ? pruneFolders(data.files, [...data.folders, parent]) : data.folders;
};

const filesFrom = (workspace: Workspace): Record<string, string> => {
  return Object.fromEntries(workspace.files.map((f) => [f.path, f.content]));
};

export const createWorkspaceStore = (workspace: Workspace) => {
  return createStore<WorkspaceState>()((set) => {
    const fromServer = (w: Workspace) => {
      const files = filesFrom(w);
      const openTabs = (w.session?.openTabs ?? []).filter((p) => p in files);
      const wanted = w.session?.activeFilePath;
      return {
        files,
        saved: { ...files },
        folders: [...w.folders],
        savedFolders: [...w.folders],
        revision: w.revision,
        openTabs,
        activePath: wanted && openTabs.includes(wanted) ? wanted : (openTabs[0] ?? null),
      };
    };

    return {
      ...fromServer(workspace),
      layout: workspace.session?.layout ?? {},
      settings: normalizeSettings(workspace.settings),
      template: workspace.template,

      load: (w) =>
        set({ ...fromServer(w), settings: normalizeSettings(w.settings), template: w.template }),

      // Buffers stay as they are: edits typed while the save was running remain dirty.
      markSaved: (w) =>
        set({ saved: filesFrom(w), savedFolders: [...w.folders], revision: w.revision }),

      setContent: (path, content) =>
        set((s) => (path in s.files ? { files: { ...s.files, [path]: content } } : s)),

      createFile: (path, content = '') =>
        set((s) => {
          const files = { ...s.files, [path]: content };
          return {
            files,
            folders: pruneFolders(files, s.folders),
            openTabs: [...s.openTabs, path],
            activePath: path,
          };
        }),

      createFolder: (path) =>
        set((s) => ({ folders: pruneFolders(s.files, [...s.folders, path]) })),

      rename: (from, to) =>
        set((s) => {
          const files = Object.fromEntries(
            Object.entries(s.files).map(([p, c]) => [
              isWithin(p, from) ? movePath(p, from, to) : p,
              c,
            ])
          );
          const move = (p: string) => (isWithin(p, from) ? movePath(p, from, to) : p);
          return {
            files,
            folders: pruneFolders(files, s.folders.map(move)),
            openTabs: s.openTabs.map(move),
            activePath: s.activePath ? move(s.activePath) : null,
          };
        }),

      remove: (path) =>
        set((s) => {
          const files = Object.fromEntries(
            Object.entries(s.files).filter(([p]) => !isWithin(p, path))
          );
          const rest = { ...s, files, folders: s.folders.filter((f) => !isWithin(f, path)) };
          const openTabs = s.openTabs.filter((p) => !isWithin(p, path));
          const active = s.activePath && !isWithin(s.activePath, path) ? s.activePath : null;
          return {
            files,
            folders: keepParent(rest, path),
            openTabs,
            activePath: active ?? openTabs[openTabs.length - 1] ?? null,
          };
        }),

      openFile: (path) =>
        set((s) =>
          path in s.files
            ? {
                openTabs: s.openTabs.includes(path) ? s.openTabs : [...s.openTabs, path],
                activePath: path,
              }
            : s
        ),

      // A closed dirty tab keeps its buffer; the explorer still shows it as unsaved.
      closeTab: (path) =>
        set((s) => {
          const index = s.openTabs.indexOf(path);
          const openTabs = s.openTabs.filter((p) => p !== path);
          const activePath =
            s.activePath === path
              ? (openTabs[Math.min(index, openTabs.length - 1)] ?? null)
              : s.activePath;
          return { openTabs, activePath };
        }),

      setLayout: (layout) => set((s) => ({ layout: { ...s.layout, ...layout } })),

      setTemplate: (template) => set({ template }),

      setSettings: (settings) =>
        set((s) => ({ settings: normalizeSettings({ ...s.settings, ...settings }) })),
    };
  });
};

export type WorkspaceStore = StoreApi<WorkspaceState>;

export const isFileDirty = (state: Pick<WorkspaceState, 'files' | 'saved'>, path: string) => {
  return state.files[path] !== state.saved[path];
};

/** Any unsaved change: content, added, removed or renamed files, or folders. */
export const isWorkspaceDirty = (
  state: Pick<WorkspaceState, 'files' | 'saved' | 'folders' | 'savedFolders'>
) => {
  const paths = Object.keys(state.files);
  return (
    paths.length !== Object.keys(state.saved).length ||
    paths.some((p) => isFileDirty(state, p)) ||
    [...state.folders].sort().join('\n') !== [...state.savedFolders].sort().join('\n')
  );
};

export const toSaveInput = (state: WorkspaceState): WorkspaceSaveInput => {
  return {
    revision: state.revision,
    files: Object.keys(state.files)
      .sort()
      .map((path) => ({ path, content: state.files[path] })),
    folders: state.folders,
  };
};

/** Tabs of files not saved yet are left out; the server would drop them anyway (D-21). */
export const toSessionInput = (state: WorkspaceState): WorkspaceSessionInput => {
  const openTabs = state.openTabs.filter((p) => p in state.saved);
  return {
    openTabs,
    activeFilePath:
      state.activePath && openTabs.includes(state.activePath) ? state.activePath : null,
    layout: state.layout,
    settings: state.settings,
  };
};

export const WorkspaceStoreContext = createContext<WorkspaceStore | null>(null);

export const useWorkspace = <T>(selector: (state: WorkspaceState) => T): T => {
  const store = useContext(WorkspaceStoreContext);
  if (!store) throw new Error('useWorkspace must be used inside a WorkspaceEditor.');
  return useStore(store, selector);
};

export const useWorkspaceStoreApi = (): WorkspaceStore => {
  const store = useContext(WorkspaceStoreContext);
  if (!store) throw new Error('useWorkspaceStoreApi must be used inside a WorkspaceEditor.');
  return store;
};
