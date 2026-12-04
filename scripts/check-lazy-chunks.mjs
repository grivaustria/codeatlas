#!/usr/bin/env node
// NFR-PERF-02: Monaco and Sandpack load lazily, only on editor and preview routes. Run after `npm run build`:
// walks the static import graph of the entry chunk in dist/ and fails if any chunk in it is (or contains) Monaco or
// Sandpack. Dynamic `import()` edges are not followed: that is exactly how those chunks should load.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const entry = /<script type="module"[^>]*src="\/(assets\/[^"]+\.js)"/.exec(html)?.[1];
if (!entry) {
  console.error('check-lazy-chunks: no module entry script in index.html');
  process.exit(1);
}

// Vite's minified static imports: `import{a as b}from"./x.js"`, `import"./x.js"`, `export{...}from"./x.js"`.
const STATIC = /(?:^|[;\s}])(?:import|export)\s*(?:[\w*{}\s,$]*?from\s*)?["'](\.\/[^"']+\.js)["']/g;
const LAZY_ONLY = [/monaco/i, /sandpack/i];
const MARKERS = ['monaco-editor', '@codesandbox/sandpack', 'sandpack-client'];

const seen = new Set();
const queue = [entry];
const problems = [];
while (queue.length > 0) {
  const file = queue.shift();
  if (seen.has(file)) continue;
  seen.add(file);
  const path = join(dist, file);
  if (!existsSync(path)) continue;
  const code = readFileSync(path, 'utf8');
  const name = file.split('/').pop();
  if (LAZY_ONLY.some((pattern) => pattern.test(name))) problems.push(`${name} is loaded eagerly`);
  MARKERS.filter((marker) => code.includes(marker)).forEach((marker) => problems.push(`${name} contains "${marker}"`));
  for (const match of code.matchAll(STATIC)) queue.push(join('assets', match[1].slice(2)).replaceAll('\\', '/'));
}

if (problems.length > 0) {
  console.error(`check-lazy-chunks: the entry's static graph (${seen.size} chunks) pulls in editor/preview code:`);
  problems.forEach((problem) => console.error(`  - ${problem}`));
  process.exit(1);
}
console.log(`check-lazy-chunks: ${seen.size} chunk(s) load with the entry; Monaco and Sandpack stay lazy.`);
