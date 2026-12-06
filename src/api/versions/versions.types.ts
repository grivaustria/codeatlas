import type { PagedParams } from '../api-types';

export type VersionSummary = {
  version: string;
  changeDescription: string;
  createdAt: string;
  fileCount: number;
  isCurrent: boolean;
  /** The version this one was restored from (D-41). */
  restoredFrom: string | null;
};

export type VersionFile = {
  path: string;
  language: string;
  /** Untrusted code: render as text only. */
  content: string;
  sizeBytes: number;
  sha256: string;
};

export type VersionDoc = { section: string; markdown: string };

export type VersionExample = {
  title: string;
  description: string | null;
  sampleCode: string | null;
  inputJson: string | null;
  expectedOutputJson: string | null;
};

export type DependencyKind = 'npm' | 'nuget' | 'asset';

export type VersionDependency = {
  kind: DependencyKind;
  packageName: string | null;
  versionRange: string | null;
  asset: { uid: string; slug: string; name: string } | null;
};

/** The 8 property kinds (D-32). */
export type PropertyKind =
  'string' | 'number' | 'boolean' | 'select' | 'multiselect' | 'color' | 'object' | 'array';

/** Kind-specific options; only the keys of the property's kind are allowed. */
export type PropertySchema = {
  maxLength?: number;
  multiline?: boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  itemKind?: 'string' | 'number' | 'boolean';
};

/** A configurable property of a component version (D-31). Values are JSON data, never code. */
export type VersionProperty = {
  name: string;
  label: string;
  kind: PropertyKind;
  schema: PropertySchema | null;
  defaultValue: unknown;
  isRequired: boolean;
};

export type VersionDetail = {
  version: string;
  changeDescription: string;
  createdAt: string;
  isCurrent: boolean;
  restoredFrom: string | null;
  files: VersionFile[];
  docs: VersionDoc[];
  examples: VersionExample[];
  dependencies: VersionDependency[];
  properties: VersionProperty[];
};

export type Bump = 'patch' | 'minor' | 'major';

/** A full snapshot; the server creates the next version from it (D-13). */
export type VersionInput = {
  bump: Bump;
  changeDescription?: string | null;
  /** The version the edit started from; a different current version is a 409. */
  baseVersion: string | null;
  files: { path: string; language?: string | null; content: string }[];
  docs: { section: string; markdown: string }[];
  examples: {
    title: string;
    description?: string | null;
    sampleCode?: string | null;
    inputJson?: string | null;
    expectedOutputJson?: string | null;
  }[];
  dependencies: {
    kind: DependencyKind;
    packageName?: string | null;
    versionRange?: string | null;
    dependsOnAssetUid?: string | null;
  }[];
  properties?: {
    name: string;
    label?: string | null;
    kind: PropertyKind;
    schema?: PropertySchema | null;
    defaultValue?: unknown;
    isRequired: boolean;
  }[];
};

export type VersionListParams = PagedParams;

export type DiffStatus = 'added' | 'removed' | 'modified' | 'unchanged';

/** One compared entry (D-42): a file, a documentation section (`docs/<section>.md`) or `properties.json`. */
export type VersionDiffEntry = {
  path: string;
  kind: 'file' | 'doc' | 'properties';
  status: DiffStatus;
  /** Untrusted text: shown, never run. Null when the entry is not in that version. */
  fromText: string | null;
  toText: string | null;
};

/** Restore a version as a new current one (D-41); the description is optional (D-64). */
export type RestoreInput = { bump: Bump; changeDescription: string };
