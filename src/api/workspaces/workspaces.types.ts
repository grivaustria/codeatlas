import type { AssetInput } from '../assets/assets.types';
/** Panel sizes in percent per panel id, as react-resizable-panels reports them (D-19). */
export type PanelLayout = Record<string, number>;

/** Restored on reopen (D-19, D-21). `0` means collapsed. */
export type WorkspaceLayout = {
  columns?: PanelLayout;
  rows?: PanelLayout;
};

/** Editor settings stored on the workspace (D-22). */
export type EditorSettings = {
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  minimap: boolean;
  /** Rebuild the preview on every edit (off: only Run rebuilds). */
  autoRefresh: boolean;
};

export type WorkspaceFile = {
  path: string;
  language: string;
  /** Untrusted code: shown in the editor only, never evaluated by the app. */
  content: string;
  sizeBytes: number;
  sha256: string;
};

export type WorkspaceSession = {
  openTabs: string[];
  activeFilePath: string | null;
  layout: WorkspaceLayout | null;
  lastOpenedAt: string;
};

export type Workspace = {
  uid: string;
  name: string;
  kind: 'asset' | 'scratch';
  /** Preview template (D-26); null = inferred from the files. */
  template: 'react-ts' | 'vanilla-ts' | 'static' | null;
  assetUid: string | null;
  assetSlug: string | null;
  /** The version the drafts were copied from. */
  baseVersion: string | null;
  /** The asset's current version; differs from `baseVersion` when a newer one exists. */
  currentVersion: string | null;
  revision: number;
  files: WorkspaceFile[];
  /** Empty folders only; folders holding files come from the file paths (D-23). */
  folders: string[];
  settings: Partial<EditorSettings> | null;
  session: WorkspaceSession | null;
};

/** A scratch project in the Scratch Workspace list (D-35). */
export type ScratchSummary = {
  uid: string;
  name: string;
  template: Workspace['template'];
  fileCount: number;
  updatedAt: string;
  isActive: boolean;
};

export type ScratchCreateInput = {
  name: string;
  template: Workspace['template'];
  files: { path: string; content: string }[];
};

/** A version from the saved drafts (D-38); the description is optional (D-64). */
export type WorkspaceVersionInput = {
  revision: number;
  bump: 'patch' | 'minor' | 'major';
  changeDescription: string;
};

/** Promote a scratch project (D-36): the saved revision and the new asset's fields. */
export type PromoteInput = { revision: number; asset: AssetInput };

/** The whole draft set (D-20); `revision` is the one the editor loaded (stale = 409). */
export type WorkspaceSaveInput = {
  revision: number;
  files: { path: string; content: string; language?: string | null }[];
  folders: string[];
};

export type WorkspaceSessionInput = {
  openTabs: string[];
  activeFilePath: string | null;
  layout: WorkspaceLayout | null;
  settings: EditorSettings | null;
};
