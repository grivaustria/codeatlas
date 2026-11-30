#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// PreToolUse hook for Bash / PowerShell: before any `git commit`, runs the commands in `precommit`
// (scripts/harness.config.json), in order — for a frontend project `npm run format`, then `npm run ci:check`.
// Exit 2 blocks the commit; stderr is shown to the AI. It blocks when a command fails, and when a command changed
// a staged file (the formatted version is not staged yet: review it, `git add` it, then commit again).
// Does nothing when `precommit` is empty or missing.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
let input = '';
for await (const chunk of process.stdin) input += chunk;
let event = {};
try {
  event = JSON.parse(input || '{}');
} catch {
  process.exit(0);
}
const cmd = String(event.tool_input?.command ?? '');
if (!/\bgit\s+(-C\s+\S+\s+)?commit\b/.test(cmd)) process.exit(0);

const cfgPath = join(root, 'scripts', 'harness.config.json');
if (!existsSync(cfgPath)) process.exit(0);
let steps = [];
try {
  steps = JSON.parse(readFileSync(cfgPath, 'utf8')).precommit ?? [];
} catch {
  process.exit(0);
}
steps = steps.filter((s) => typeof s === 'string' && s.trim() && !s.includes('<'));
if (!steps.length) process.exit(0);

const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).stdout ?? '';
const staged = git('diff', '--cached', '--name-only', '-z').split('\0').filter(Boolean);
// Unstaged change of each staged file; a step that edits a staged file changes its entry.
const worktreeDiffs = () => new Map(staged.map((f) => [f, git('diff', '--', f)]));
const block = (why) => {
  console.error(`Blocked by the harness (precommit-gates): ${why}`);
  process.exit(2);
};
const tail = (text, n = 40) => text.trim().split(/\r?\n/).slice(-n).join('\n');

for (const step of steps) {
  const before = worktreeDiffs();
  const r = spawnSync(step, { cwd: root, encoding: 'utf8', shell: true, maxBuffer: 64 * 1024 * 1024, timeout: 540000 });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  if (r.status !== 0) block(`\`${step}\` failed (exit ${r.status ?? 'timeout'}). Fix it, then commit again.\n${tail(out)}`);
  const after = worktreeDiffs();
  const changed = staged.filter((f) => before.get(f) !== after.get(f));
  if (changed.length) block(`\`${step}\` changed staged files that are not re-staged: ${changed.join(', ')}. Review the change, \`git add\` them, then commit again.`);
}
process.exit(0);
