#!/usr/bin/env node
/* eslint-disable -- AI harness file (tooling-ci pack), owned by the kit. */
// Leak guard: fails when a tracked (or new, not ignored) file contains a term from your private denylist, e.g.
// a former employer's or client's names, people, domains or product terms that must never enter this repo.
//
// The denylist never lives in the repo. It comes from:
//   LEAK_TERMS_FILE=<path to a file outside the repo>   (local: set it once in your shell profile)
//   LEAK_TERMS=<terms, one per line>                    (CI: a repository secret)
// One term per line; '#' starts a comment. A plain term matches case-insensitively as a substring;
// /pattern/flags is a regular expression.
//
// Usage: node scripts/check-leaks.mjs [--quiet]
// Exit codes: 0 clean (or no denylist configured), 1 leak found. Matches are reported as "term #N", never the term.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';

const quiet = process.argv.includes('--quiet');
const raw = process.env.LEAK_TERMS_FILE && existsSync(process.env.LEAK_TERMS_FILE)
  ? readFileSync(process.env.LEAK_TERMS_FILE, 'utf8')
  : (process.env.LEAK_TERMS ?? '');

const terms = raw
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'))
  .map((t) => {
    const re = /^\/(.+)\/([a-z]*)$/.exec(t);
    return re ? new RegExp(re[1], re[2].includes('i') ? re[2] : re[2] + 'i') : new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  });

if (!terms.length) {
  if (!quiet) console.log('check-leaks: no denylist configured (set LEAK_TERMS_FILE or LEAK_TERMS); skipped.');
  process.exit(0);
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
const files = [...new Set([...git('ls-files', '-z').split('\0'), ...git('ls-files', '-z', '--others', '--exclude-standard').split('\0')])]
  .filter((f) => f && existsSync(f) && statSync(f).isFile() && statSync(f).size <= 2 * 1024 * 1024);

// Paths can contain a term too: print them with every term masked, so the output never reveals the list.
const masked = (path) => terms.reduce((p, re) => p.replace(new RegExp(re.source, 'gi'), '***'), path);

const hits = [];
for (const file of files) {
  const buf = readFileSync(file);
  if (buf.includes(0)) continue; // binary
  const lines = buf.toString('utf8').split(/\r?\n/);
  terms.forEach((re, i) => {
    if (re.test(file)) hits.push(`${masked(file)}  (file name)  term #${i + 1}`);
    lines.forEach((line, n) => {
      if (re.test(line)) hits.push(`${masked(file)}:${n + 1}  term #${i + 1}`);
    });
  });
}

if (hits.length) {
  console.error(`check-leaks: ${hits.length} match(es) of the private denylist (${terms.length} terms, ${files.length} files):`);
  hits.slice(0, 200).forEach((h) => console.error(`  ${h}`));
  console.error('Remove or genericize these before committing (see docs/ai/foundation-tooling-ci.md §4).');
  process.exit(1);
}
if (!quiet) console.log(`check-leaks: clean (${terms.length} terms, ${files.length} files).`);
