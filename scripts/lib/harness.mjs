/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// Shared helpers for the harness scripts. No dependencies beyond Node itself (Node 18+).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// scripts/lib/harness.mjs → repo root is two levels up.
export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const isWin = process.platform === 'win32';

export const readJson = (path, fallback) => {
  if (!existsSync(path)) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing ${path}`);
  }
  return JSON.parse(readFileSync(path, 'utf8'));
};

export const loadConfig = () => readJson(join(root, 'scripts', 'harness.config.json'));
export const baselinePath = join(root, 'scripts', 'gates-baseline.json');
export const loadBaseline = () => readJson(baselinePath);

/** Run a shell command line, streaming output. Returns the exit status. */
export const runLine = (line, { quiet = false } = {}) => {
  if (!quiet) console.log(`\n> ${line}`);
  const r = spawnSync(line, { cwd: root, stdio: ['ignore', quiet ? 'ignore' : 'inherit', quiet ? 'ignore' : 'inherit'], shell: true });
  return r.status ?? 1;
};

/** Run a command and capture its output. */
export const capture = (cmd, args, opts = {}) =>
  spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: isWin, ...opts });

export const sha256File = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

export const toPosix = (p) => p.split(sep).join('/');
export const rel = (abs) => toPosix(relative(root, abs));

export const placeholder = (v) => typeof v === 'string' && /^<.*>$/.test(v.trim());

export const warnRuntime = (config) => {
  const want = config.runtime?.node;
  if (!want || placeholder(want)) return;
  const major = process.versions.node.split('.')[0];
  if (String(want).split('.')[0] !== major) console.warn(`WARNING: Node ${process.versions.node}; the project standard is Node ${want}.`);
};

// ---------- test runners ----------
// Each adapter builds the command for a JSON-reporting run and parses the report into stable keys:
// "<repo-relative file> :: <full test name>".

const keyOf = (file, test) => `${rel(file.name)} :: ${test.fullName ?? [...(test.ancestorTitles ?? []), test.title].join(' ')}`;
const failedKeys = (report) =>
  report.testResults.flatMap((f) => (f.assertionResults ?? []).filter((t) => t.status === 'failed').map((t) => keyOf(f, t)));
const suiteErrors = (report) =>
  report.testResults.filter((f) => f.status === 'failed' && !(f.assertionResults ?? []).some((t) => t.status === 'failed')).map((f) => rel(f.name));

const jestLike = {
  parse: (path) => {
    const report = JSON.parse(readFileSync(path, 'utf8'));
    return {
      total: report.numTotalTests,
      passed: report.numPassedTests,
      failing: failedKeys(report),
      suiteErrors: suiteErrors(report),
      files: report.testResults.length,
    };
  },
};

export const runners = {
  vitest: {
    ...jestLike,
    full: (out, extra = []) => `npx vitest run --reporter=dot --reporter=json --outputFile.json="${out}" ${extra.join(' ')}`,
    serial: (files, out) => `npx vitest run ${files.map((f) => `"${f}"`).join(' ')} --no-file-parallelism --reporter=dot --reporter=json --outputFile.json="${out}"`,
  },
  jest: {
    ...jestLike,
    full: (out, extra = []) => `npx jest --json --outputFile="${out}" ${extra.join(' ')}`,
    serial: (files, out) => `npx jest ${files.map((f) => `"${f}"`).join(' ')} --runInBand --json --outputFile="${out}"`,
  },
};

export const runnerFor = (config) => {
  const name = config.gates?.tests?.runner;
  if (!name || name === 'none') return null;
  const r = runners[name];
  if (!r) throw new Error(`Unknown test runner "${name}" in harness.config.json (supported: ${Object.keys(runners).join(', ')}, none)`);
  return r;
};

// ---------- dependency audit ----------
export const npmAudit = () => {
  const r = capture('npm', ['audit', '--omit=dev', '--json']);
  const v = JSON.parse(r.stdout || '{}').metadata?.vulnerabilities;
  if (!v) throw new Error('could not read npm audit output (network?)');
  return { critical: v.critical ?? 0, high: v.high ?? 0, moderate: v.moderate ?? 0, low: v.low ?? 0 };
};

// ---------- hooks ----------
export const readStdinJson = async () => {
  let data = '';
  for await (const chunk of process.stdin) data += chunk;
  try {
    return JSON.parse(data || '{}');
  } catch {
    return {};
  }
};
