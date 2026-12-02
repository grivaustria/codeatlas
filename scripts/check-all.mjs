#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// Runs every quality gate and compares the results with scripts/gates-baseline.json.
// A gate fails only on a regression: a new failing test (that also fails on a serial re-run), a red static gate,
// or a higher audit count when the lockfile changed. Commands come from scripts/harness.config.json.
// Usage: npm run check:all              (all gates)
//        npm run check:all -- --quick    (skip the test suite)
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { loadBaseline, loadConfig, npmAudit, root, runLine, runnerFor, sha256File, warnRuntime } from './lib/harness.mjs';

const quick = process.argv.includes('--quick');
const config = loadConfig();
const baseline = loadBaseline();
const reportsDir = join(root, 'reports');
mkdirSync(reportsDir, { recursive: true });

const results = [];
const record = (gate, ok, detail) => {
  results.push({ gate, ok, detail });
  console.log(`\n${ok ? 'PASS' : 'FAIL'}  ${gate}  ${detail}`);
};

warnRuntime(config);

// 1. Static gates: green at baseline, so any failure is a regression.
for (const g of config.gates?.static ?? []) record(g.name, runLine(g.cmd) === 0, g.cmd);

// 2. Tests: may be red at baseline; fail only on failures not listed in the baseline.
const runner = runnerFor(config);
if (!runner) {
  console.log('\nSKIP  tests (gates.tests.runner is none)');
} else if (quick) {
  console.log('\nSKIP  tests (--quick)');
} else {
  const reportFile = join(reportsDir, 'tests.json');
  rmSync(reportFile, { force: true });
  runLine(runner.full(reportFile, config.gates.tests.extraArgs ?? []));
  if (!existsSync(reportFile)) {
    record('tests', false, 'the test runner produced no report');
  } else {
    const run = runner.parse(reportFile);
    const knownFailures = baseline.tests?.knownFailures ?? [];
    const knownFlaky = baseline.tests?.knownFlaky ?? [];
    // Only deterministic known failures are excused. Known-flaky tests get the same serial re-run as any other
    // unexpected failure, so a real regression in one of them is still caught.
    const known = new Set(knownFailures);
    const unexpected = run.failing.filter((k) => !known.has(k));
    const fixed = knownFailures.filter((k) => !run.failing.includes(k));

    let added = unexpected;
    let flaky = [];
    if (unexpected.length) {
      const files = [...new Set(unexpected.map((k) => k.split(' :: ')[0]))];
      console.log(`\n${unexpected.length} unexpected failure(s); re-running ${files.length} file(s) once, serially, to rule out flakiness under load.`);
      const rerunFile = join(reportsDir, 'tests-rerun.json');
      rmSync(rerunFile, { force: true });
      runLine(runner.serial(files, rerunFile));
      const again = existsSync(rerunFile) ? new Set(runner.parse(rerunFile).failing) : new Set(unexpected);
      added = unexpected.filter((k) => again.has(k));
      flaky = unexpected.filter((k) => !again.has(k));
    }
    added.forEach((k) => console.log(`  NEW FAILURE: ${k}`));
    flaky.forEach((k) => console.log(`  FLAKY (failed under load, passed on re-run): ${k}`));
    run.suiteErrors.forEach((f) => console.log(`  SUITE ERROR: ${f}`));
    const newlyFlaky = flaky.filter((k) => !knownFlaky.includes(k));
    if (newlyFlaky.length) console.log(`  ${newlyFlaky.length} flaky test(s) not yet listed: add them to tests.knownFlaky in scripts/gates-baseline.json (documentation only) in a separate commit.`);
    if (fixed.length) console.log(`  ${fixed.length} known failure(s) now pass: remove them from scripts/gates-baseline.json.`);
    if (baseline.tests?.totalTests && run.total < baseline.tests.totalTests) console.log(`  WARNING: ${run.total} tests ran; the baseline recorded ${baseline.tests.totalTests}. Were tests deleted or skipped?`);
    record(
      'tests',
      added.length === 0 && run.suiteErrors.length === 0,
      `${run.passed}/${run.total} passed, ${run.failing.length} failed (baseline ${knownFailures.length} known + ${knownFlaky.length} flaky), ${added.length} new, ${flaky.length} flaky`,
    );
  }
}

// 3. Dependency audit: may be red at baseline. A higher count fails only if this change touched the lockfile;
// otherwise the increase comes from newly published advisories: report it and re-baseline in a separate commit.
const audit = config.gates?.audit ?? {};
if (audit.kind === 'npm') {
  try {
    const counts = npmAudit();
    const b = baseline.audit ?? {};
    const worse = ['critical', 'high', 'moderate', 'low'].filter((s) => counts[s] > (b[s] ?? 0));
    const lockPath = join(root, audit.lockfile ?? 'package-lock.json');
    const depsChanged = !existsSync(lockPath) || sha256File(lockPath) !== b.lockfileSha256;
    const counted = `critical ${counts.critical}, high ${counts.high}, moderate ${counts.moderate}, low ${counts.low} (baseline ${b.critical ?? 0}/${b.high ?? 0}/${b.moderate ?? 0}/${b.low ?? 0})`;
    if (worse.length && !depsChanged) {
      console.log('  The lockfile is unchanged, so the increase is from newly published advisories, not this change.');
      console.log('  Re-baseline in a separate commit: npm run baseline:measure -- --audit-only --write');
    }
    record(
      'audit',
      worse.length === 0 || !depsChanged,
      `${counted}${worse.length ? ' — increased: ' + worse.join(', ') + (depsChanged ? ' (dependencies changed)' : ' (upstream advisories; dependencies unchanged)') : ''}`,
    );
  } catch (e) {
    record('audit', false, e.message);
  }
} else {
  console.log('\nSKIP  audit (gates.audit.kind is not npm)');
}

// 4. Dependency licences (docs/ai/legal-compliance.md §2): fails only on a denied licence with no recorded exception,
// so existing debt is recorded once in legal.licenses.exceptions and never re-flagged.
if (config.legal?.licenses?.enabled === false) console.log('\nSKIP  licences (legal.licenses.enabled is false)');
else if (!existsSync(join(root, 'scripts', 'check-licenses.mjs'))) console.log('\nSKIP  licences (scripts/check-licenses.mjs not installed)');
else {
  const status = runLine(`"${process.execPath}" scripts/check-licenses.mjs --quiet`);
  record('licences', status === 0, status === 0 ? 'no blocking licences (npm run check:licenses for the review list)' : 'denied licence without an exception: npm run check:licenses');
}

console.log('\n## check:all summary');
results.forEach((r) => console.log(`- ${r.ok ? 'PASS' : 'FAIL'}  ${r.gate.padEnd(11)} ${r.detail}`));
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} gate(s) regressed against the baseline. REGRESSIONS FOUND` : '\nNo regressions against the baseline.');
process.exit(failed.length ? 1 : 0);
