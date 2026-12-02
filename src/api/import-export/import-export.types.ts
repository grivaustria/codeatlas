// Import and export (FR-IO-01/02, D-43…D-46). Upload content is untrusted data: shown as text only.

export type ImportFile = { path: string; language: string; sizeBytes: number };

/** An asset the upload would create; an empty fingerprint means it has errors and cannot be imported. */
export type ImportCandidate = {
  index: number;
  fingerprint: string;
  name: string;
  summary: string;
  typeCode: string;
  technologyCode: string | null;
  categoryUid: string | null;
  categoryName: string | null;
  visibility: 'Private' | 'Public';
  tags: string[];
  suggestedSlug: string;
  slugTaken: boolean;
  files: ImportFile[];
  docSections: string[];
  exampleCount: number;
  dependencyCount: number;
  propertyCount: number;
  warnings: string[];
  errors: string[];
};

export type ImportPreview = { candidates: ImportCandidate[]; warnings: string[] };

/** The owner's choice for one included candidate. */
export type ImportChoice = {
  index: number;
  fingerprint: string;
  name: string;
  summary: string;
  typeCode: string;
  technologyCode: string | null;
  categoryUid: string | null;
  visibility: 'Private' | 'Public';
  /** Required (with holder and year) when visibility is Public. */
  licenseCode: string | null;
  copyrightHolder: string | null;
  copyrightYear: number | null;
};

export type ImportedAsset = { uid: string; slug: string; name: string; version: string };

export type ImportResult = { assets: ImportedAsset[] };

/** `docs` exports only the documentation of a version. */
export type ExportPart = 'all' | 'docs';

/** What to download: one version, a workspace's saved files, several assets' current versions, or an npm package (D-50). */
export type ExportTarget =
  | { kind: 'version'; assetUid: string; slug: string; version: string; part: ExportPart }
  | { kind: 'workspace'; workspaceUid: string; name: string }
  | { kind: 'collection'; assetUids: string[] }
  | { kind: 'npm'; assetUid: string; slug: string; version: string };
