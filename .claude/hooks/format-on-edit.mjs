#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// PostToolUse hook for Edit / Write / MultiEdit: formats the file the AI just changed with the project formatter
// (harness.config.json → format.cmd, only for format.extensions). Never blocks: formatting problems are reported
// to the AI on stderr but the hook always exits 0.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { extname, isAbsolute, join, relative } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
let input = '';
for await (const chunk of process.stdin) input += chunk;
let event = {};
try {
  event = JSON.parse(input || '{}');
} catch {
  process.exit(0);
}
const file = event.tool_input?.file_path;
if (!file) process.exit(0);
const abs = isAbsolute(file) ? file : join(root, file);
const relPath = relative(root, abs);
if (relPath.startsWith('..') || /node_modules|[/\\]dist[/\\]|[/\\]\.git[/\\]/.test(abs) || !existsSync(abs)) process.exit(0);

const cfgPath = join(root, 'scripts', 'harness.config.json');
if (!existsSync(cfgPath)) process.exit(0);
let fmt;
try {
  fmt = JSON.parse(readFileSync(cfgPath, 'utf8')).format;
} catch {
  process.exit(0);
}
if (!fmt?.cmd || /^<.*>$/.test(fmt.cmd) || !(fmt.extensions ?? []).includes(extname(abs))) process.exit(0);

const r = spawnSync(`${fmt.cmd} "${relPath}"`, { cwd: root, shell: true, encoding: 'utf8', timeout: 60000 });
if (r.status !== 0) console.error(`format-on-edit: "${fmt.cmd}" failed on ${relPath}: ${(r.stderr || r.stdout || '').trim().split('\n')[0]}`);
process.exit(0);
