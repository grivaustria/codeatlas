#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// PreToolUse hook for Bash / PowerShell: blocks commands the AI must never run, whatever the permission mode.
// Exit 2 blocks the call; stderr is shown to the AI. The permission rules in .claude/settings.json are the first line;
// this hook backs them up because a Read deny does not stop `cat .env` through a shell.
import { execSync } from 'node:child_process';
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
if (!cmd) process.exit(0);

const block = (why) => {
  console.error(`Blocked by the harness (guard-bash): ${why}\nIf this is really needed, ask the developer to run it themselves.`);
  process.exit(2);
};

// 1. Secret files, by any reader: cat, type, Get-Content, less, head, grep, cp, source, …
//    .env.example / .env.sample / .env.template are fine.
const secretFile = /(^|[\s'"=/\\:])\.env(?!\.(example|sample|template)\b)(\.[\w.-]+)?(?=$|[\s'"|;&)>])|\.harness-secrets\b|[\w-]\.(pem|key|pfx|p12)(?=$|[\s'"|;&>])|\bid_(rsa|ed25519|ecdsa)\b|(^|[\s'"/\\])secrets[/\\]/i;
if (secretFile.test(cmd)) block('the command touches a secret file (.env*, keys, secrets/). Name the variable you need and what it is for; the developer adds it.');

// 2. Printing tokens.
if (/\bgh\s+auth\s+token\b|\baz\s+account\s+get-access-token\b(?!.*\|\s*(Out-Null|>\s*\$null))/i.test(cmd)) block('printing an access token.');
if (/\b(printenv|Get-ChildItem\s+env:|gci\s+env:|\$env:\w*(TOKEN|SECRET|PASSWORD|PAT|KEY)\b)/i.test(cmd)) block('dumping environment variables that may hold secrets.');

// 3. Destructive or history-rewriting git.
if (/\bgit\s+push\b[^|;&]*\s(--force(?!-with-lease)|-f\b)/.test(cmd)) block('force push. Use --force-with-lease, and only with the developer\'s OK.');
if (/\bgit\s+reset\s+[^|;&]*--hard\b/.test(cmd)) block('git reset --hard discards work.');
if (/\bgit\s+clean\s+[^|;&]*-[a-z]*f/.test(cmd)) block('git clean -f deletes untracked files.');
if (/--no-verify\b/.test(cmd)) block('--no-verify skips the hooks the project relies on.');
if (/\brm\s+(-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r)\b|\bRemove-Item\b[^|;&]*-Recurse[^|;&]*-Force\b/i.test(cmd) && /(\s|^)(\/|~|\.|\*|[A-Za-z]:\\?)(\s|$)/.test(cmd)) block('recursive force delete of a root, home, current or wildcard path.');

// 4. Committing directly on a protected branch.
if (/\bgit\s+(commit|merge|cherry-pick|rebase)\b/.test(cmd)) {
  let protectedBranches = ['main', 'master'];
  const cfg = join(root, 'scripts', 'harness.config.json');
  if (existsSync(cfg)) {
    try {
      const list = JSON.parse(readFileSync(cfg, 'utf8')).protectedBranches;
      if (Array.isArray(list) && list.length) protectedBranches = list.filter((b) => !b.includes('<'));
    } catch {
      /* keep defaults */
    }
  }
  let branch = '';
  try {
    // symbolic-ref also works on an unborn branch (a repo with no commits yet); empty when HEAD is detached.
    branch = execSync('git symbolic-ref --short -q HEAD', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    /* not a repo, or detached HEAD */
  }
  const isProtected = protectedBranches.some((p) => (p.includes('*') ? new RegExp(`^${p.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`).test(branch) : p === branch));
  if (branch && isProtected) block(`"${branch}" is a protected branch. Work on a branch (in a worktree) instead.`);
}

// 5. Pull-request merge method (harness.config.json → merge.method: rebase | squash | merge). Only enforced when set.
//    GitHub: `gh pr merge` must name exactly that method. Azure DevOps: completing a PR must pass the matching
//    --merge-strategy (rebase → rebase, squash → squash, merge → noFastForward).
const ghMerge = /\bgh\s+pr\s+merge\b/.test(cmd);
const adoComplete = /\baz\s+repos\s+pr\s+update\b/.test(cmd) && /--status\s+completed\b/i.test(cmd);
if (ghMerge || adoComplete) {
  let method = '';
  const cfg = join(root, 'scripts', 'harness.config.json');
  if (existsSync(cfg)) {
    try {
      method = String(JSON.parse(readFileSync(cfg, 'utf8')).merge?.method ?? '');
    } catch {
      /* not enforced */
    }
  }
  if (['rebase', 'squash', 'merge'].includes(method)) {
    const howTo = `merge.method is "${method}" (scripts/harness.config.json)`;
    if (ghMerge) {
      const flags = { rebase: /\s(--rebase|-r)\b/, squash: /\s(--squash|-s)\b/, merge: /\s(--merge|-m)\b/ };
      const used = Object.keys(flags).filter((m) => flags[m].test(cmd));
      if (used.length !== 1 || used[0] !== method) block(`${howTo}: merge with \`gh pr merge <n> --${method}\` and no other method flag.`);
    } else {
      const strategy = { rebase: 'rebase', squash: 'squash', merge: 'noFastForward' }[method];
      if (!new RegExp(`--merge-strategy\\s+${strategy}\\b`, 'i').test(cmd)) block(`${howTo}: complete the PR with \`--merge-strategy ${strategy}\`.`);
    }
  }
}

process.exit(0);
