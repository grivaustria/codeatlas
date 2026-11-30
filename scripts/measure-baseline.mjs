#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// Measures the gates baseline: runs the full test suite several times, records the tests that failed in EVERY run
// as knownFailures and those that failed in SOME runs as knownFlaky, plus the audit counts and the lockfile hash.
// Prints the proposed baseline; writes scripts/gates-baseline.json only with --write.
// Usage: npm run baseline:measure                          (3 runs, print only)
//        npm run baseline:measure -- --runs 5 --write
//        npm run baseline:measure -- --audit-only --write  (re-baseline audit counts only)
// Measure on a clean checkout of the base branch, never on a feature branch.
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { baselinePath, loadBaseline, loadConfig, npmAudit, root, runLine, runnerFor, sha256File } from './lib/harness.mjs';

const argv = process.argv.slice(2);
const write = argv.includes('--write');
const auditOnly = argv.includes('--audit-only');
const runsArg = argv.indexOf('--runs');
const runs = runsArg > -1 ? Number(argv[runsArg + 1]) : 3;
if (!Number.isInteger(runs) || runs < 1) throw new Error('--runs must be a positive integer');

const config = loadConfig();
const old = existsSync(baselinePath) ? loadBaseline() : {};
const next = structuredClone(old);
next.tests ??= { totalTests: 0, knownFailures: [], knownFlaky: [] };
next.audit ??= {};

const sh = (cmd) => {
  try {
    return execSync(cmd, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '?';
  }
};
const today = new Date().toISOString().slice(0, 10);
const dirty = sh('git status --porcelain') !== '' ? ' (DIRTY TREE)' : '';
next.measuredOn = `${sh('git rev-parse --abbrev-ref HEAD')} @ ${sh('git rev-parse --short HEAD')}${dirty}, ${today}, Node ${process.versions.node}, ${process.platform}`;

const runner = runnerFor(config);
if (!auditOnly && runner) {
  const reportsDir = join(root, 'reports');
  mkdirSync(reportsDir, { recursive: true });
  const sets = [];
  let total = 0;
  for (let i = 1; i <= runs; i += 1) {
    console.log(`\n==== Run ${i}/${runs} ====`);
    const out = join(reportsDir, `baseline-run-${i}.json`);
    rmSync(out, { force: true });
    runLine(runner.full(out, config.gates.tests.extraArgs ?? []));
    if (!existsSync(out)) throw new Error(`Run ${i} produced no report`);
    const r = runner.parse(out);
    total = Math.max(total, r.total);
    sets.push(new Set(r.failing));
    console.log(`Run ${i}: ${r.total} tests, ${r.failing.length} failing`);
  }
  const all = [...new Set(sets.flatMap((s) => [...s]))].sort();
  next.tests.totalTests = total;
  next.tests.knownFailures = all.filter((k) => sets.every((s) => s.has(k)));
  next.tests.knownFlaky = all.filter((k) => !sets.every((s) => s.has(k)));
  console.log(`\nFailing in every run: ${next.tests.knownFailures.length}; in some runs (flaky): ${next.tests.knownFlaky.length}; tests: ${total}`);
  const grew = next.tests.knownFailures.filter((k) => !(old.tests?.knownFailures ?? []).includes(k));
  if (old.tests?.knownFailures?.length && grew.length) console.log(`WARNING: ${grew.length} known failure(s) are NEW versus the old baseline. A baseline must only shrink; triage them before writing.`);
}

if (config.gates?.audit?.kind === 'npm') {
  const counts = npmAudit();
  const lock = join(root, config.gates.audit.lockfile ?? 'package-lock.json');
  next.audit = { ...counts, lockfileSha256: existsSync(lock) ? sha256File(lock) : '', measured: today };
  console.log(`Audit: ${JSON.stringify(counts)}`);
}

const text = JSON.stringify(next, null, 2) + '\n';
if (write) {
  writeFileSync(baselinePath, text);
  console.log(`\nWrote ${baselinePath}. Commit it on its own ("chore(gates): re-baseline …").`);
} else {
  console.log('\nProposed scripts/gates-baseline.json (not written; re-run with --write):\n');
  console.log(text);
}
