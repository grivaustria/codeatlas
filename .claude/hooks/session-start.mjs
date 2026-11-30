#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// SessionStart hook: prints context the AI must read before any task (CLAUDE.md §10, Stage 1 Ground).
// Its stdout is added to the session context. Never fails.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const out = [];
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');

const version = read(join(root, '.claude', 'harness-version')).trim();
out.push(`AI harness ${version || '(version unknown)'} is installed. Read CLAUDE.md before any task.`);

// Last 10 lessons.
const lessons = read(join(root, 'self-improve.md'));
const entries = lessons.split('\n').filter((l) => /^- \d{4}-\d{2}-\d{2}/.test(l));
if (entries.length) out.push('', `Last ${Math.min(10, entries.length)} lessons (self-improve.md):`, ...entries.slice(-10));

// Plans in progress.
const plansDir = join(root, 'docs', 'ai', 'plans');
if (existsSync(plansDir)) {
  const active = readdirSync(plansDir)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .map((f) => ({ f, head: read(join(plansDir, f)).split('\n').slice(0, 5).join(' ') }))
    .filter(({ head }) => /\*\*Status:\*\*\s*(In progress|Approved|On hold)/i.test(head))
    .map(({ f, head }) => `- docs/ai/plans/${f} (${/\*\*Status:\*\*\s*([^·*]+)/i.exec(head)?.[1].trim()})`);
  if (active.length) out.push('', 'Active plans — if the task overlaps one, name it and ask whether to use, update or leave it:', ...active);
}

// Blocking open questions.
const reg = read(join(root, 'docs', 'ai', 'registers.md'));
const open = reg.split('\n').filter((l) => /^\|\s*Q-\d+/.test(l) && /\|\s*Yes\s*\|\s*$/i.test(l));
if (open.length) out.push('', 'Blocking open questions (docs/ai/registers.md):', ...open);

console.log(out.join('\n'));
process.exit(0);
