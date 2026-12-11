import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import CssWorker from 'monaco-editor/language/css/css.worker?worker';
import HtmlWorker from 'monaco-editor/language/html/html.worker?worker';
import JsonWorker from 'monaco-editor/language/json/json.worker?worker';
import TsWorker from 'monaco-editor/language/typescript/ts.worker?worker';
// Root paths: @types/react does not export its .d.ts files, so they are read from node_modules as text.
import reactGlobalTypes from '/node_modules/@types/react/global.d.ts?raw';
import reactTypes from '/node_modules/@types/react/index.d.ts?raw';
import jsxRuntimeTypes from '/node_modules/@types/react/jsx-runtime.d.ts?raw';
import cssTypes from '/node_modules/csstype/index.d.ts?raw';

// Loaded only by the lazy Monaco pane (NFR-PERF-02). Monaco comes from the local bundle through
// `loader.config`, never from a CDN, and its workers are same-origin Vite chunks (D-18).

const WORKERS: Record<string, () => Worker> = {
  json: () => new JsonWorker(),
  css: () => new CssWorker(),
  scss: () => new CssWorker(),
  less: () => new CssWorker(),
  html: () => new HtmlWorker(),
  handlebars: () => new HtmlWorker(),
  razor: () => new HtmlWorker(),
  typescript: () => new TsWorker(),
  javascript: () => new TsWorker(),
};

let configured = false;

/** Idempotent: workers, local bundle, TypeScript options and React type definitions. */
export const configureMonaco = () => {
  if (configured) return monaco;
  configured = true;

  self.MonacoEnvironment = {
    getWorker: (_id: string, label: string) => (WORKERS[label] ?? (() => new EditorWorker()))(),
  };
  loader.config({ monaco });

  const ts = monaco.typescript;
  const options = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    esModuleInterop: true,
    allowJs: true,
    allowNonTsExtensions: true,
    isolatedModules: true,
    skipLibCheck: true,
  };
  ts.typescriptDefaults.setCompilerOptions(options);
  ts.javascriptDefaults.setCompilerOptions(options);
  ts.typescriptDefaults.setEagerModelSync(true);

  // React types under node_modules so `import { useState } from 'react'` and JSX type-check.
  const libs: [string, string][] = [
    [reactTypes, 'file:///node_modules/@types/react/index.d.ts'],
    [reactGlobalTypes, 'file:///node_modules/@types/react/global.d.ts'],
    [jsxRuntimeTypes, 'file:///node_modules/@types/react/jsx-runtime.d.ts'],
    [cssTypes, 'file:///node_modules/csstype/index.d.ts'],
  ];
  for (const [content, path] of libs) {
    ts.typescriptDefaults.addExtraLib(content, path);
    ts.javascriptDefaults.addExtraLib(content, path);
  }
  return monaco;
};

export type Monaco = typeof monaco;
