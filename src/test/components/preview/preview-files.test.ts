import { describe, expect, it } from 'vitest';
import { resolveBundler, frameOrigins } from '@/components/preview/bundler-config';
import { importedPackages, packageNameOf } from '@/components/preview/import-scan';
import {
  buildPreview,
  findEntry,
  GENERATED_ENTRY,
  GENERATED_PROPS,
  inferTemplate,
} from '@/components/preview/preview-files';

const allowList = [
  { packageName: 'react', versionRange: '^19.0.0' },
  { packageName: 'react-dom', versionRange: '^19.0.0' },
  { packageName: 'clsx', versionRange: '^2.1.0' },
  { packageName: 'date-fns', versionRange: '^4.0.0' },
  { packageName: '@tailwindcss/browser', versionRange: '^4.0.0' },
];

describe('import scan', () => {
  it('reduces specifiers to package names and ignores local paths and URLs', () => {
    expect(packageNameOf('date-fns/format')).toBe('date-fns');
    expect(packageNameOf('@scope/pkg/sub')).toBe('@scope/pkg');
    expect(packageNameOf('./local')).toBeNull();
    expect(packageNameOf('/abs')).toBeNull();
    expect(packageNameOf('https://example.test/x.js')).toBeNull();
    expect(packageNameOf('node:fs')).toBeNull();
  });

  it('finds static, dynamic, re-export and require imports, but not commented ones', () => {
    const files = {
      'a.tsx': [
        "import React, { useState } from 'react';",
        "import type { Locale } from 'date-fns';",
        "import 'side-effect';",
        "export { x } from '@scope/lib/deep';",
        "const lazy = import('lazy-pkg');",
        "const req = require('cjs-pkg');",
        "// import nope from 'commented';",
        "/* import alsoNope from 'block-commented'; */",
        "import local from './local';",
      ].join('\n'),
      'styles.css': "@import 'not-code';",
    };
    expect(importedPackages(files)).toEqual([
      '@scope/lib',
      'cjs-pkg',
      'date-fns',
      'lazy-pkg',
      'react',
      'side-effect',
    ]);
  });
});

describe('preview builder', () => {
  it('infers the template and finds the entry by convention', () => {
    expect(inferTemplate(['src/button.tsx'])).toBe('react-ts');
    expect(inferTemplate(['index.html', 'app.js'])).toBe('static');
    expect(inferTemplate(['src/format.ts'])).toBe('vanilla-ts');
    expect(findEntry('react-ts', ['src/App.tsx', 'preview.tsx'])).toBe('preview.tsx');
    expect(findEntry('vanilla-ts', ['src/index.ts'])).toBe('src/index.ts');
    expect(findEntry('static', ['pages/index.html'])).toBeNull();
  });

  it('mounts the React entry through a generated file with Tailwind when allowed', () => {
    const setup = buildPreview(
      { 'preview.tsx': "import clsx from 'clsx';\nexport default () => null;" },
      'react-ts',
      allowList
    );
    expect(setup.entry).toBe(GENERATED_ENTRY);
    expect(setup.files[GENERATED_ENTRY]).toContain("import '@tailwindcss/browser';");
    expect(setup.files[GENERATED_ENTRY]).toContain("import Preview from '../preview';");
    expect(setup.dependencies).toEqual({
      react: '^19.0.0',
      'react-dom': '^19.0.0',
      clsx: '^2.1.0',
      '@tailwindcss/browser': '^4.0.0',
    });
    expect(setup.blocked).toEqual([]);
  });

  it('only gives the bundler allowed packages and reports the rest', () => {
    const setup = buildPreview(
      { 'index.ts': "import _ from 'lodash';\nimport { format } from 'date-fns';" },
      'vanilla-ts',
      allowList
    );
    expect(setup.entry).toBe('/index.ts');
    expect(setup.dependencies).toEqual({ 'date-fns': '^4.0.0' });
    expect(setup.blocked).toEqual(['lodash']);
  });

  it('holds only the given files plus the generated entry and props (isolation, D-30)', () => {
    const sources = { 'src/App.tsx': 'export default () => null;', 'src/a.css': '.a{}' };
    const setup = buildPreview(sources, 'react-ts', allowList, { title: 'Hi' });
    expect(Object.keys(setup.files).sort()).toEqual([
      GENERATED_ENTRY,
      GENERATED_PROPS,
      '/src/App.tsx',
      '/src/a.css',
    ]);
    expect(JSON.stringify(setup)).not.toMatch(/token|localStorage|sessionStorage/i);
  });

  it('passes configuration values to the React preview as JSON data (D-33)', () => {
    const sources = { 'preview.tsx': 'export default (p: { title: string }) => p.title;' };
    const setup = buildPreview(sources, 'react-ts', allowList, { title: 'Hi', count: 2 });
    expect(JSON.parse(setup.files[GENERATED_PROPS])).toEqual({ title: 'Hi', count: 2 });
    expect(setup.files[GENERATED_ENTRY]).toContain("import props from './props.json';");
    expect(setup.files[GENERATED_ENTRY]).toContain('<Preview {...props} />');
    expect(buildPreview(sources, 'react-ts', allowList).files[GENERATED_PROPS]).toBe('{}');
    expect(
      buildPreview({ 'index.ts': '' }, 'vanilla-ts', allowList, { a: 1 }).files[GENERATED_PROPS]
    ).toBeUndefined();
  });

  it('reports a missing entry and leaves static previews without packages', () => {
    expect(buildPreview({ 'src/button.tsx': '' }, 'react-ts', allowList).entry).toBeNull();
    const page = buildPreview(
      { 'index.html': "<script>import('x')</script>" },
      'static',
      allowList
    );
    expect(page.entry).toBe('/index.html');
    expect(page.dependencies).toEqual({});
  });
});

describe('bundler guard', () => {
  const app = 'https://atlas.example.test';

  it('uses the hosted bundler when nothing is configured', () => {
    expect(resolveBundler(undefined, app)).toEqual({ status: 'ok', url: undefined });
    expect(frameOrigins('')).toEqual(['https://*.codesandbox.io']);
  });

  it('refuses a bundler on the app origin, plain http or an invalid URL', () => {
    expect(resolveBundler('https://atlas.example.test/bundler', app).status).toBe('refused');
    expect(resolveBundler('http://bundler.example.test', app).status).toBe('refused');
    expect(resolveBundler('not a url', app).status).toBe('refused');
  });

  it('accepts a self-hosted bundler on another origin', () => {
    expect(resolveBundler('https://preview.example.test/', app)).toEqual({
      status: 'ok',
      url: 'https://preview.example.test/',
    });
    expect(frameOrigins('https://preview.example.test')).toEqual([
      'https://preview.example.test',
      'https://*.preview.example.test',
    ]);
  });
});
