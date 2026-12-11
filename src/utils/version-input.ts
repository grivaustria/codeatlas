import type { Bump, VersionDetail, VersionInput } from '@/api/versions';

/** The snapshot body of a version, ready to be changed and saved as the next one (D-13). */
export type SnapshotBody = Omit<VersionInput, 'bump' | 'changeDescription' | 'baseVersion'>;

export const toSnapshotBody = (version: VersionDetail | undefined): SnapshotBody => {
  if (!version) return { files: [], docs: [], examples: [], dependencies: [], properties: [] };
  return {
    files: version.files.map((f) => ({ path: f.path, language: f.language, content: f.content })),
    docs: version.docs.map((d) => ({ section: d.section, markdown: d.markdown })),
    examples: version.examples.map((e) => ({
      title: e.title,
      description: e.description,
      sampleCode: e.sampleCode,
      inputJson: e.inputJson,
      expectedOutputJson: e.expectedOutputJson,
    })),
    dependencies: version.dependencies.map((d) => ({
      kind: d.kind,
      packageName: d.packageName,
      versionRange: d.versionRange,
      dependsOnAssetUid: d.asset?.uid ?? null,
    })),
    // Properties are part of the snapshot (D-31): leaving them out would drop them on the next save.
    properties: version.properties.map((p) => ({
      name: p.name,
      label: p.label,
      kind: p.kind,
      schema: p.schema,
      defaultValue: p.defaultValue,
      isRequired: p.isRequired,
    })),
  };
};

/** The number the server will give the next version: 1.0.0 when there is none yet. */
export const nextVersion = (current: string | null, bump: Bump): string => {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(current ?? '');
  if (!match) return '1.0.0';
  const [major, minor, patch] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
};
