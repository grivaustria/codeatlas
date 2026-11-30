#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// PreToolUse hook for Read / Edit / Write / MultiEdit / NotebookEdit / Grep / Glob: blocks any secret path,
// even when a permission rule would allow it. Exit 2 blocks the call; stderr is shown to the AI.
import { basename } from 'node:path';

let input = '';
for await (const chunk of process.stdin) input += chunk;
let event = {};
try {
  event = JSON.parse(input || '{}');
} catch {
  process.exit(0);
}
const ti = event.tool_input ?? {};
const paths = [ti.file_path, ti.path, ti.notebook_path, ti.pattern, ti.glob].filter((p) => typeof p === 'string' && p);

const isSecret = (p) => {
  const norm = p.replace(/\\/g, '/');
  const name = basename(norm);
  if (/^\.env(\..+)?$/i.test(name) && !/^\.env\.(example|sample|template)$/i.test(name)) return true;
  if (/\.(pem|key|pfx|p12)$/i.test(name)) return true;
  if (/^id_(rsa|ed25519|ecdsa)(\.pub)?$/.test(name)) return true;
  if (/(^|\/)(secrets|\.harness-secrets)(\/|$)/i.test(norm)) return true;
  // Glob/Grep patterns aimed at env files (".env*", "**/.env.local").
  if (/(^|\/)\.env(\*|\.\*|\.local|\.development|\.production)?$/i.test(norm)) return true;
  return false;
};

const hit = paths.find(isSecret);
if (hit) {
  console.error(`Blocked by the harness (guard-secrets): "${hit}" is a secret file. The AI never opens, reads, edits or prints secrets. Name the variable you need and what it is for; the developer adds it.`);
  process.exit(2);
}
process.exit(0);
