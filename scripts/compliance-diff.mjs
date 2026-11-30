#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// Pre-commit compliance check: the linter plus the compliance-audit search checks, judged on lines ADDED in the diff
// only (a new file counts in full), so existing debt never blocks and new code meets the rules from day one.
// Rules come from the modules listed in scripts/harness.config.json → compliance.rules; their IDs match the
// compliance-audit skill's tables.
// Usage: npm run check:compliance                         (working tree + untracked vs HEAD, before a commit)
//        npm run check:compliance -- --base origin/main   (whole branch, for review)
//        npm run check:compliance -- --quiet              (print only when something is wrong; used by the Stop hook)
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig, root } from './lib/harness.mjs';

const argv = process.argv.slice(2);
const baseArg = argv.indexOf('--base');
const base = baseArg > -1 ? argv[baseArg + 1] : 'HEAD';
const quiet = argv.includes('--quiet');
const config = loadConfig();
const cc = config.compliance ?? {};

const git = (args) => {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) {
    console.error(r.stderr);
    process.exit(2);
  }
  return r.stdout;
};

// ---- which files changed ----
const hasHead = spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: root }).status === 0;
const changed = new Map();
if (hasHead) {
  git(['diff', '--no-renames', '--name-status', '--merge-base', base])
    .split('\n')
    .map((l) => l.split('\t'))
    .filter(([status, path]) => path && status !== 'D')
    .forEach(([status, path]) => changed.set(path, status === 'A' ? 'A' : 'M'));
}
git(['ls-files', '--others', '--exclude-standard'])
  .split('\n')
  .filter(Boolean)
  .forEach((path) => changed.set(path, 'A'));
if (!hasHead) git(['ls-files']).split('\n').filter(Boolean).forEach((p) => changed.set(p, 'A'));

const dirs = cc.sourceDirs ?? ['src/'];
const exts = cc.extensions ?? ['.ts', '.tsx', '.js', '.jsx'];
const files = [...changed.keys()].filter((p) => dirs.some((d) => p.startsWith(d)) && exts.some((e) => p.endsWith(e)) && existsSync(join(root, p)));

// ---- rules ----
const LINE_RULES = [];
const FILE_RULES = [];
const STRUCTURAL = [];
for (const mod of cc.rules ?? ['scripts/compliance-rules.mjs']) {
  const m = await import(pathToFileURL(join(root, mod)).href);
  const set = m.default(config);
  LINE_RULES.push(...(set.line ?? []));
  FILE_RULES.push(...(set.file ?? []));
  if (set.structural) STRUCTURAL.push(set.structural);
}

const findings = [];
const add = (level, path, line, id, msg) => findings.push({ level, path, line, id, msg });

const addedLines = (path, lines) => {
  if (changed.get(path) === 'A') return new Set(lines.map((_, i) => i + 1));
  const added = new Set();
  let n = 0;
  let inHunk = false;
  git(['diff', '-U0', '--merge-base', base, '--', path])
    .split('\n')
    .forEach((l) => {
      const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
      if (hunk) {
        n = Number(hunk[1]);
        inHunk = true;
        return;
      }
      if (inHunk && l.startsWith('+')) {
        added.add(n);
        n += 1;
      }
    });
  return added;
};

const addedByFile = new Map();
for (const path of files) {
  const isNew = changed.get(path) === 'A';
  const text = readFileSync(join(root, path), 'utf8');
  const lines = text.split(/\r?\n/);
  const count = lines[lines.length - 1] === '' ? lines.length - 1 : lines.length;
  const added = addedLines(path, lines);
  addedByFile.set(path, added);
  const ctx = { path, name: basename(path), isNew, text, lines, count, config };

  for (const r of FILE_RULES) {
    if (r.applies && !r.applies(path)) continue;
    const msg = r.check(ctx);
    if (msg) add(typeof r.level === 'function' ? r.level(ctx) : r.level, path, 1, r.id, msg);
  }
  const active = LINE_RULES.filter((r) => (!r.applies || r.applies(path)) && (!r.when || r.when(ctx)));
  lines.forEach((line, i) => {
    if (!added.has(i + 1)) return;
    active.filter((r) => r.re.test(line) && !(r.skip && r.skip.test(line))).forEach((r) => add(r.level, path, i + 1, r.id, r.msg));
  });
}

// ---- linter: errors anywhere in changed files, warnings only on added lines ----
const lintTargets = files.filter((p) => /\.(m?[jt]sx?)$/.test(p));
const eslintBin = join(root, 'node_modules', 'eslint', 'bin', 'eslint.js');
if (cc.lint === 'eslint' && lintTargets.length && existsSync(eslintBin)) {
  const r = spawnSync(process.execPath, [eslintBin, '--format', 'json', ...lintTargets], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  let report = [];
  try {
    report = r.stdout ? JSON.parse(r.stdout) : [];
  } catch {
    add('violation', '(eslint)', 0, 'eslint', 'could not parse ESLint output; run the linter directly');
  }
  report.forEach((f) => {
    const path = relative(root, f.filePath).split(sep).join('/');
    const added = addedByFile.get(path) ?? new Set();
    f.messages
      .filter((m) => m.ruleId && m.ruleId !== 'max-lines')
      .filter((m) => m.severity === 2 || added.has(m.line))
      .forEach((m) => add('violation', path, m.line, `eslint:${m.ruleId}`, m.message));
  });
}

const structural = files.filter((p) => STRUCTURAL.some((fn) => fn(p)));
const violations = findings.filter((f) => f.level === 'violation').length;

if (quiet && !violations) process.exit(0);

const print = (title, level) => {
  const list = findings.filter((f) => f.level === level).sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line);
  if (!list.length) return;
  console.log(`\n${title}`);
  list.forEach((f) => console.log(`  ${f.path}:${f.line}  [${f.id}] ${f.msg}`));
};

console.log(`Compliance check: ${files.length} changed file(s) in ${dirs.join(', ')} vs ${hasHead ? base : '(no commits yet)'}`);
print('VIOLATIONS', 'violation');
if (!quiet) print('REVIEW (not blocking)', 'review');
if (structural.length && !quiet) {
  console.log('\nNEEDS STRUCTURAL AUDIT (compliance-audit diff mode)');
  structural.forEach((p) => console.log(`  ${p}`));
}
const next = structural.length ? 'run the structural audit on the files above' : 'ready to commit';
console.log(`\nResult: ${violations ? `${violations} violation(s), fix before committing` : `Clean, ${next}`}`);
process.exit(violations ? 1 : 0);
