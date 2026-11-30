#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// Stop hook: runs the diff compliance check before the AI ends its turn, so violations surface before it says "done".
// Exit 2 sends the violations back to the AI once; when the AI is already continuing because of this hook
// (stop_hook_active), it lets the turn end to avoid a loop. Does nothing when there are no changes.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
let input = '';
for await (const chunk of process.stdin) input += chunk;
let event = {};
try {
  event = JSON.parse(input || '{}');
} catch {
  /* ignore */
}
if (event.stop_hook_active) process.exit(0);

const script = join(root, 'scripts', 'compliance-diff.mjs');
if (!existsSync(script)) process.exit(0);
const status = spawnSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' });
if (status.status !== 0 || !status.stdout.trim()) process.exit(0);

const r = spawnSync(process.execPath, [script, '--quiet'], { cwd: root, encoding: 'utf8', timeout: 120000 });
if (r.status === 1) {
  console.error(`check:compliance found violations in the uncommitted changes. Fix them (or say why not) before finishing:\n${r.stdout.trim()}`);
  process.exit(2);
}
process.exit(0);
