#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// Doc-claim checker: re-runs the counts the docs quote and fails when they drift, turning "docs are claims" into a gate.
//
// Mark a claim in any Markdown file under docs/ai/, CLAUDE.md or self-improve.md like this:
//   <!-- claim: git ls-files 'src/**/*.test.ts*' | wc -l = 42 -->
// The command runs from the repo root in a shell; its trimmed stdout must equal the value after the LAST " = ".
// Usage: node scripts/doc-claims.mjs            (check, exit 1 on drift)
//        node scripts/doc-claims.mjs --list     (list claims without running them)
// Claims run real shell commands: keep them read-only (git ls-files, grep -c, wc -l) and review them like code.
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { rel, root } from './lib/harness.mjs';

const listOnly = process.argv.includes('--list');
const files = [];
const walk = (dir) => {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.md')) files.push(p);
  }
};
walk(join(root, 'docs', 'ai'));
['CLAUDE.md', 'self-improve.md'].map((f) => join(root, f)).filter(existsSync).forEach((f) => files.push(f));

const CLAIM = /<!--\s*claim:\s*([\s\S]+?)\s*-->/g;
const WRITEY = /\b(rm|mv|cp|git\s+(push|commit|reset|checkout|clean)|npm\s+(install|i|ci)|curl|wget|Remove-Item|Set-Content|Out-File)\b|>\s*[^&]/;

let drift = 0;
let checked = 0;
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(CLAIM)) {
    const body = m[1];
    const at = body.lastIndexOf(' = ');
    if (at < 0) {
      console.log(`SKIP  ${rel(file)}: claim without " = <expected>": ${body}`);
      continue;
    }
    const cmd = body.slice(0, at).trim();
    const expected = body.slice(at + 3).trim();
    const where = `${rel(file)}:${text.slice(0, m.index).split('\n').length}`;
    if (/^</.test(cmd) || /^<.*>$/.test(expected)) {
      console.log(`SKIP  ${where}: placeholder claim (fill it in)`);
      continue;
    }
    if (listOnly) {
      console.log(`${where}  ${cmd}  = ${expected}`);
      continue;
    }
    if (WRITEY.test(cmd)) {
      console.log(`REFUSED ${where}: claim command looks like it writes or fetches: ${cmd}`);
      drift += 1;
      continue;
    }
    let actual;
    try {
      actual = execSync(cmd, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    } catch (e) {
      actual = `ERROR: ${(e.stderr || e.message).trim().split('\n')[0]}`;
    }
    checked += 1;
    if (actual === expected) console.log(`OK    ${where}  ${expected}`);
    else {
      drift += 1;
      console.log(`DRIFT ${where}  doc says ${expected}, now ${actual}\n      ${cmd}`);
    }
  }
}
if (!listOnly) {
  console.log(`\n${checked} claim(s) checked, ${drift} drifted.`);
  process.exit(drift ? 1 : 0);
}
