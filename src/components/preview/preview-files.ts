import { importedPackages } from './import-scan';

// Turns workspace or version files into a Sandpack setup (D-26…D-28, D-33). Pure: the result holds only
// the given files plus the generated entry and props file, never app data or tokens (D-30).

export type PreviewTemplate = 'react-ts' | 'vanilla-ts' | 'static';

export const PREVIEW_TEMPLATES: { id: PreviewTemplate; label: string }[] = [
  { id: 'react-ts', label: 'React (TypeScript)' },
  { id: 'vanilla-ts', label: 'TypeScript (console)' },
  { id: 'static', label: 'HTML / CSS / JS' },
];

export type AllowedPackage = { packageName: string; versionRange: string };

export const GENERATED_ENTRY = '/__codeatlas/index.tsx';
/** The configuration values as JSON data; a control change rewrites only this file (D-33). */
export const GENERATED_PROPS = '/__codeatlas/props.json';
const TAILWIND = '@tailwindcss/browser';
const REACT_DEFAULTS: Record<string, string> = { react: '^19.0.0', 'react-dom': '^19.0.0' };

const ENTRIES: Record<PreviewTemplate, string[]> = {
  'react-ts': ['preview.tsx', 'src/preview.tsx', 'App.tsx', 'src/App.tsx'],
  'vanilla-ts': ['index.ts', 'src/index.ts', 'main.ts', 'src/main.ts', 'index.js', 'src/index.js'],
  static: ['index.html'],
};

/** What to create when there is no entry (D-27). */
export const STARTER_FILES: Record<PreviewTemplate, { path: string; content: string }> = {
  'react-ts': {
    path: 'preview.tsx',
    content:
      "// The preview renders this file's default export.\nexport default function Preview() {\n  return <p>Hello from the preview.</p>;\n}\n",
  },
  'vanilla-ts': {
    path: 'index.ts',
    content:
      "// The preview runs this file; its console output shows in the Console panel.\nconsole.log('Hello from the preview.');\n",
  },
  static: {
    path: 'index.html',
    content:
      '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <title>Preview</title>\n  </head>\n  <body>\n    <p>Hello from the preview.</p>\n  </body>\n</html>\n',
  },
};

export const isPreviewTemplate = (value: unknown): value is PreviewTemplate => {
  return PREVIEW_TEMPLATES.some((t) => t.id === value);
};

/** A sensible template when none was chosen: JSX means React, a root page means static, else console. */
export const inferTemplate = (paths: readonly string[]): PreviewTemplate => {
  if (paths.some((p) => /\.[jt]sx$/i.test(p))) return 'react-ts';
  if (paths.includes('index.html')) return 'static';
  if (paths.some((p) => /\.[cm]?[jt]s$/i.test(p))) return 'vanilla-ts';
  return 'react-ts';
};

export const findEntry = (template: PreviewTemplate, paths: readonly string[]): string | null => {
  return ENTRIES[template].find((candidate) => paths.includes(candidate)) ?? null;
};

export type PreviewSetup = {
  template: PreviewTemplate;
  /** Sandpack files: every given file at `/<path>`, plus the generated entry for React. */
  files: Record<string, string>;
  /** Sandpack entry path; null when the files have none (the panel offers a starter file). */
  entry: string | null;
  dependencies: Record<string, string>;
  /** Imported packages that are not on the template's allow-list: never given to the bundler. */
  blocked: string[];
};

const reactEntry = (entryPath: string, tailwind: boolean): string => {
  const target = `../${entryPath.replace(/\.tsx$/, '')}`;
  return [
    tailwind ? `import '${TAILWIND}';` : '',
    "import { StrictMode } from 'react';",
    "import { createRoot } from 'react-dom/client';",
    `import Preview from '${target}';`,
    "import props from './props.json';",
    '',
    "const host = document.getElementById('root') ?? document.body.appendChild(document.createElement('div'));",
    'createRoot(host).render(<StrictMode><Preview {...props} /></StrictMode>);',
    '',
  ]
    .filter((line, i) => i > 0 || line)
    .join('\n');
};

export const buildPreview = (
  sources: Record<string, string>,
  template: PreviewTemplate,
  allowList: readonly AllowedPackage[],
  props: Record<string, unknown> = {}
): PreviewSetup => {
  const paths = Object.keys(sources);
  const files = Object.fromEntries(Object.entries(sources).map(([p, c]) => [`/${p}`, c]));
  const entryPath = findEntry(template, paths);
  if (template === 'static') {
    return {
      template,
      files,
      entry: entryPath ? `/${entryPath}` : null,
      dependencies: {},
      blocked: [],
    };
  }

  const allowed = new Map(allowList.map((a) => [a.packageName, a.versionRange]));
  const builtIn = template === 'react-ts' ? REACT_DEFAULTS : {};
  const imported = importedPackages(sources);
  const blocked = imported.filter((name) => !allowed.has(name) && !(name in builtIn));
  const dependencies: Record<string, string> = { ...builtIn };
  imported
    .filter((name) => allowed.has(name))
    .forEach((name) => (dependencies[name] = allowed.get(name)!));
  Object.keys(builtIn).forEach((name) => (dependencies[name] = allowed.get(name) ?? builtIn[name]));

  if (template === 'vanilla-ts') {
    return { template, files, entry: entryPath ? `/${entryPath}` : null, dependencies, blocked };
  }

  const tailwind = allowed.has(TAILWIND);
  if (tailwind) dependencies[TAILWIND] = allowed.get(TAILWIND)!;
  if (!entryPath) return { template, files, entry: null, dependencies, blocked };
  return {
    template,
    files: {
      ...files,
      [GENERATED_ENTRY]: reactEntry(entryPath, tailwind),
      [GENERATED_PROPS]: JSON.stringify(props),
    },
    entry: GENERATED_ENTRY,
    dependencies,
    blocked,
  };
};
