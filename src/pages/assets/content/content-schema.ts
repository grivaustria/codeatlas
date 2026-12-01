import { z } from 'zod';
import { DOC_SECTIONS } from '@/constants/doc-sections';
import type { SnapshotBody } from '@/utils/version-input';

// Mirrors the server's snapshot rules (VersionSnapshot, AssetPath). The server checks again.

export const MAX_FILES = 50;
const MAX_FILE_BYTES = 256 * 1024;
const MAX_DOC_BYTES = 128 * 1024;
const MAX_EXAMPLE_BYTES = 64 * 1024;
export const MAX_EXAMPLES = 30;
export const MAX_DEPENDENCIES = 50;

const bytes = (text: string) => new TextEncoder().encode(text).length;

export function normalizePath(raw: string): string {
  return raw.trim().replace(/\\/g, '/');
}

/** Null when valid, else the reason (same rules as the server). */
export function pathProblem(raw: string): string | null {
  const path = normalizePath(raw);
  if (path.length === 0) return 'Enter a file path.';
  if (path.length > 260) return 'At most 260 characters.';
  if (path.startsWith('/') || /^[A-Za-z]:/.test(path))
    return 'Use a relative path (no leading slash or drive letter).';
  if (!/^[A-Za-z0-9._@\-/]+$/.test(path))
    return "Use only letters, digits, '.', '_', '-', '@' and '/'.";
  const segments = path.split('/');
  if (segments.some((s) => s.length === 0))
    return "Remove the empty folder name ('//' or a trailing '/').";
  if (segments.some((s) => s === '.' || s === '..')) return "'.' and '..' are not allowed.";
  return null;
}

function jsonProblem(text: string): string | null {
  if (text.trim().length === 0) return null;
  try {
    JSON.parse(text);
    return null;
  } catch {
    return 'Enter valid JSON.';
  }
}

const NPM_NAME = /^(?=.{1,214}$)(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
const NUGET_NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}$/;
const VERSION_RANGE = /^[0-9A-Za-z.^~<>=*|\-+ [\](),]{1,64}$/;

const fileSchema = z.object({
  path: z.string().superRefine((value, ctx) => {
    const problem = pathProblem(value);
    if (problem) ctx.addIssue({ code: 'custom', message: problem });
  }),
  language: z.string().max(32, 'At most 32 characters.'),
  content: z
    .string()
    .refine(
      (v) => bytes(v) <= MAX_FILE_BYTES,
      `A file may be at most ${MAX_FILE_BYTES / 1024} KB.`
    ),
});

const exampleSchema = z.object({
  title: z.string().trim().min(1, 'Give the example a title.').max(120, 'At most 120 characters.'),
  description: z.string().max(1000, 'At most 1000 characters.'),
  sampleCode: z.string().refine((v) => bytes(v) <= MAX_EXAMPLE_BYTES, 'At most 64 KB.'),
  inputJson: z.string(),
  expectedOutputJson: z.string(),
});

const dependencySchema = z.object({
  kind: z.enum(['npm', 'nuget', 'asset']),
  packageName: z.string(),
  versionRange: z.string(),
  dependsOnAssetUid: z.string(),
  /** UI only: the chosen asset's name. */
  assetLabel: z.string(),
});

export const contentSchema = z
  .object({
    files: z.array(fileSchema).max(MAX_FILES, `At most ${MAX_FILES} files per version.`),
    docs: z.array(
      z.object({
        section: z.string(),
        markdown: z
          .string()
          .refine(
            (v) => bytes(v) <= MAX_DOC_BYTES,
            `A section may be at most ${MAX_DOC_BYTES / 1024} KB.`
          ),
      })
    ),
    examples: z.array(exampleSchema).max(MAX_EXAMPLES, `At most ${MAX_EXAMPLES} examples.`),
    dependencies: z.array(dependencySchema).max(MAX_DEPENDENCIES, `At most ${MAX_DEPENDENCIES}.`),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>();
    value.files.forEach((f, i) => {
      const key = normalizePath(f.path).toLowerCase();
      if (key && seen.has(key))
        ctx.addIssue({
          code: 'custom',
          path: ['files', i, 'path'],
          message: 'This path is used twice.',
        });
      seen.add(key);
    });
    value.examples.forEach((e, i) => {
      const input = jsonProblem(e.inputJson);
      if (input)
        ctx.addIssue({ code: 'custom', path: ['examples', i, 'inputJson'], message: input });
      const output = jsonProblem(e.expectedOutputJson);
      if (output)
        ctx.addIssue({
          code: 'custom',
          path: ['examples', i, 'expectedOutputJson'],
          message: output,
        });
    });
    const keys = new Set<string>();
    value.dependencies.forEach((d, i) => {
      const at = (field: string, message: string) =>
        ctx.addIssue({ code: 'custom', path: ['dependencies', i, field], message });
      if (d.kind === 'asset') {
        if (!d.dependsOnAssetUid) at('dependsOnAssetUid', 'Choose the asset this depends on.');
      } else {
        const name = d.packageName.trim();
        const valid = d.kind === 'npm' ? NPM_NAME.test(name) : NUGET_NAME.test(name);
        if (!valid) at('packageName', `Enter a valid ${d.kind} package name.`);
        if (d.versionRange.trim() && !VERSION_RANGE.test(d.versionRange.trim()))
          at('versionRange', 'Use a version range such as ^1.2.0.');
      }
      const key = `${d.kind}:${d.kind === 'asset' ? d.dependsOnAssetUid : d.packageName.trim().toLowerCase()}`;
      if (keys.has(key))
        at(d.kind === 'asset' ? 'dependsOnAssetUid' : 'packageName', 'Listed twice.');
      keys.add(key);
    });
  });

export type ContentValues = z.infer<typeof contentSchema>;

/** Form values from a snapshot: every doc section gets a row so each has a textarea. */
export function toFormValues(
  body: SnapshotBody,
  assetNames: Record<string, string>
): ContentValues {
  return {
    files: body.files.map((f) => ({
      path: f.path,
      language: f.language ?? '',
      content: f.content,
    })),
    docs: DOC_SECTIONS.map((s) => ({
      section: s.id,
      markdown: body.docs.find((d) => d.section === s.id)?.markdown ?? '',
    })),
    examples: body.examples.map((e) => ({
      title: e.title,
      description: e.description ?? '',
      sampleCode: e.sampleCode ?? '',
      inputJson: e.inputJson ?? '',
      expectedOutputJson: e.expectedOutputJson ?? '',
    })),
    dependencies: body.dependencies.map((d) => ({
      kind: d.kind,
      packageName: d.packageName ?? '',
      versionRange: d.versionRange ?? '',
      dependsOnAssetUid: d.dependsOnAssetUid ?? '',
      assetLabel: d.dependsOnAssetUid ? (assetNames[d.dependsOnAssetUid] ?? '') : '',
    })),
  };
}

/** The request body from valid form values; blank docs and optional fields are left out. */
export function toSnapshotBodyFromForm(values: ContentValues): SnapshotBody {
  const blank = (v: string) => (v.trim().length === 0 ? null : v);
  return {
    files: values.files.map((f) => ({
      path: normalizePath(f.path),
      language: blank(f.language),
      content: f.content,
    })),
    docs: values.docs.filter((d) => d.markdown.trim().length > 0),
    examples: values.examples.map((e) => ({
      title: e.title.trim(),
      description: blank(e.description),
      sampleCode: blank(e.sampleCode),
      inputJson: blank(e.inputJson),
      expectedOutputJson: blank(e.expectedOutputJson),
    })),
    dependencies: values.dependencies.map((d) =>
      d.kind === 'asset'
        ? { kind: d.kind, dependsOnAssetUid: d.dependsOnAssetUid }
        : {
            kind: d.kind,
            packageName: d.packageName.trim(),
            versionRange: blank(d.versionRange.trim()),
          }
    ),
  };
}
