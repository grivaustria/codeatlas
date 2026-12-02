#!/usr/bin/env node
/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// Dependency licence gate (docs/ai/legal-compliance.md §2). Sorts every production dependency, transitive ones
// included, into allow / review / deny by its SPDX licence, using legal.licenses in scripts/harness.config.json.
//   npm:  package-lock.json (lockfile v2/v3 records each package's licence); falls back to node_modules/<pkg>/package.json.
//   .NET: every obj/project.assets.json (run `dotnet restore` first) + the nuspec files in the NuGet cache.
// Fails (exit 1) only on a DENY licence, or an unknown one when legal.licenses.unknown is "deny", that has no entry in
// legal.licenses.exceptions — the exceptions list is the baseline, so existing debt is recorded once, not re-flagged.
// Usage: npm run check:licenses                         (report)
//        npm run check:licenses -- --quiet              (print only problems)
//        npm run check:licenses -- --dev                (include devDependencies)
//        npm run check:licenses -- --notices <file>     (also write a third-party notices file for distribution;
//                                                        a .txt file is plain text, anything else Markdown)
//        npm run check:licenses -- --ecosystem npm      (only npm, or only nuget; e.g. notices for a web front end)
//        npm run check:licenses -- --include a,b        (also these dev packages, whose code ships in the bundle;
//                                                        or list them in legal.notices.include)
//        npm run check:licenses -- --json               (machine-readable)
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const opt = (n) => (argv.indexOf(`--${n}`) > -1 ? argv[argv.indexOf(`--${n}`) + 1] : undefined);

let config = {};
const cfgPath = join(root, 'scripts', 'harness.config.json');
if (existsSync(cfgPath)) {
  try {
    config = JSON.parse(readFileSync(cfgPath, 'utf8'));
  } catch (e) {
    console.error(`check-licenses: cannot parse ${cfgPath}: ${e.message}`);
    process.exit(2);
  }
}
const real = (list) => (Array.isArray(list) ? list.filter((x) => typeof x === 'string' && !/^<.*>$/.test(x)) : null);
const lc = config.legal?.licenses ?? {};
const DEFAULTS = {
  allow: ['MIT', 'MIT-0', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'Apache-2.0', 'Unlicense', 'CC0-1.0', 'Zlib', 'BSL-1.0', 'BlueOak-1.0.0', 'Python-2.0', 'PSF-2.0', 'CC-BY-3.0', 'CC-BY-4.0', 'OFL-1.1', 'X11', 'PostgreSQL', 'W3C', 'W3C-20150513', 'Unicode-DFS-2016', 'Unicode-3.0'],
  review: ['MPL-*', 'LGPL-*', 'EPL-*', 'CDDL-*', 'CC-BY-SA-*', 'MS-PL', 'MS-RL', 'Artistic-*', 'WTFPL', 'JSON', 'Hippocratic-*', 'BSD', 'SEE-LICENSE-IN'],
  deny: ['GPL-*', 'AGPL-*', 'SSPL-*', 'EUPL-*', 'OSL-*', 'BUSL-*', 'Elastic-*', 'Commons-Clause', 'CC-BY-NC-*', 'CC-BY-ND-*', 'PolyForm-*', 'UNLICENSED'],
};
const policy = {
  allow: real(lc.allow) ?? DEFAULTS.allow,
  review: real(lc.review) ?? DEFAULTS.review,
  deny: real(lc.deny) ?? DEFAULTS.deny,
  unknown: lc.unknown === 'deny' ? 'deny' : 'review',
  includeDev: flag('dev') || lc.includeDev === true,
  exceptions: Array.isArray(lc.exceptions) ? lc.exceptions.filter((e) => e && typeof e.package === 'string' && !/^<.*>$/.test(e.package)) : [],
};
const ecosystem = opt('ecosystem');
if (ecosystem && !['npm', 'nuget'].includes(ecosystem)) {
  console.error('check-licenses: --ecosystem is npm or nuget');
  process.exit(2);
}
// Dev packages whose code still ships (e.g. CSS a bundler inlines, a bundler's runtime helpers).
const includeNames = new Set([
  ...(real(config.legal?.notices?.include) ?? []),
  ...(opt('include') ?? '').split(',').map((n) => n.trim()).filter(Boolean),
]);
if (lc.enabled === false) {
  console.log('check-licenses: disabled (legal.licenses.enabled is false)');
  process.exit(0);
}

// ---------- licence expression → class ----------
const RANK = { deny: 0, unknown: 1, review: 2, allow: 3 };
const ALIASES = {
  'MIT LICENSE': 'MIT', 'THE MIT LICENSE': 'MIT', 'MIT/X11': 'MIT', 'EXPAT': 'MIT',
  'APACHE 2.0': 'Apache-2.0', 'APACHE-2': 'Apache-2.0', 'APACHE 2': 'Apache-2.0', 'APACHE LICENSE 2.0': 'Apache-2.0', 'APACHE LICENSE, VERSION 2.0': 'Apache-2.0', 'APACHE2': 'Apache-2.0',
  'BSD-2': 'BSD-2-Clause', 'BSD-3': 'BSD-3-Clause', 'NEW BSD': 'BSD-3-Clause', 'SIMPLIFIED BSD': 'BSD-2-Clause',
  'ISC LICENSE': 'ISC', 'PUBLIC DOMAIN': 'Unlicense', 'CC0': 'CC0-1.0',
  'GPL': 'GPL-*', 'GPLV2': 'GPL-2.0', 'GPLV3': 'GPL-3.0', 'LGPL': 'LGPL-*', 'AGPL': 'AGPL-*', 'MPL': 'MPL-*',
};
const URLS = [
  [/licenses\.nuget\.org\/([^/?#]+)/i, (m) => decodeURIComponent(m[1])],
  [/opensource\.org\/licenses?\/(MIT|BSD-[23]-Clause|Apache-2\.0|ISC)/i, (m) => m[1]],
  [/apache\.org\/licenses\/LICENSE-2\.0/i, () => 'Apache-2.0'],
  [/github\.com\/dotnet\/[\w.-]+\/blob\/[\w.-]+\/LICENSE(\.TXT|\.md)?$/i, () => 'MIT'],
];
const norm = (id) => {
  const s = id.trim().replace(/^\(+|\)+$/g, '');
  const up = s.toUpperCase();
  if (ALIASES[up]) return ALIASES[up];
  if (/^SEE LICENSE IN\b/i.test(s) || /^LICENSEREF-/i.test(s)) return 'SEE-LICENSE-IN';
  return s.replace(/\+$/, '-or-later');
};
const glob = (pat, id) => {
  const re = new RegExp(`^${pat.split('*').map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`, 'i');
  return re.test(id);
};
const classifyId = (raw) => {
  const id = norm(raw);
  if (!id) return 'unknown';
  if (policy.deny.some((p) => glob(p, id))) return 'deny';
  if (policy.allow.some((p) => glob(p, id))) return 'allow';
  if (policy.review.some((p) => glob(p, id))) return 'review';
  return 'unknown';
};
// Minimal SPDX expression evaluation: OR → best alternative, AND → worst part, "X WITH exception" → X.
const classify = (expr) => {
  if (!expr || typeof expr !== 'string' || !expr.trim()) return 'unknown';
  if (/^SEE LICENSE IN\b/i.test(expr.trim())) return classifyId('SEE LICENSE IN');
  const tokens = expr.replace(/\(/g, ' ( ').replace(/\)/g, ' ) ').split(/\s+/).filter(Boolean);
  let i = 0;
  const best = (a, b) => (RANK[a] >= RANK[b] ? a : b);
  const worst = (a, b) => (RANK[a] <= RANK[b] ? a : b);
  const atom = () => {
    if (tokens[i] === '(') {
      i += 1;
      const v = orExpr();
      if (tokens[i] === ')') i += 1;
      return v;
    }
    const words = [];
    while (i < tokens.length && !['AND', 'OR', ')', 'WITH', 'and', 'or'].includes(tokens[i])) words.push(tokens[i++]);
    if (tokens[i] === 'WITH') i += 2;
    return classifyId(words.join(' '));
  };
  const andExpr = () => {
    let v = atom();
    while (/^and$/i.test(tokens[i] ?? '')) {
      i += 1;
      v = worst(v, atom());
    }
    return v;
  };
  const orExpr = () => {
    let v = andExpr();
    while (/^or$/i.test(tokens[i] ?? '')) {
      i += 1;
      v = best(v, andExpr());
    }
    return v;
  };
  // Free text with spaces and no operators ("MIT License") is a single id.
  if (!/\s(AND|OR|WITH)\s|[()]/i.test(expr)) return classifyId(expr);
  return orExpr();
};
const licenseOf = (meta) => {
  if (!meta) return '';
  if (typeof meta.license === 'string') return meta.license;
  if (meta.license?.type) return meta.license.type;
  if (Array.isArray(meta.licenses)) return meta.licenses.map((l) => (typeof l === 'string' ? l : l?.type)).filter(Boolean).join(' OR ');
  return '';
};

// ---------- collect packages ----------
const packages = [];
const add = (ecosystem, name, version, license, licenseFiles = [], homepage = '') => packages.push({ ecosystem, name, version, license, licenseFiles, homepage });
// Every licence, copying and notice file a package ships (Apache-2.0 requires its NOTICE as well as the licence;
// some packages also bundle others' notices in ThirdPartyNotices.txt).
const licenseFilesIn = (dir) =>
  existsSync(dir) ? readdirSync(dir).filter((f) => /^(licen[cs]e|copying|notice|third-?party-?notices)([.-]|$)/i.test(f)).sort().map((f) => join(dir, f)) : [];
const homepageOf = (dir) => {
  try {
    const pj = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    const repo = typeof pj.repository === 'string' ? pj.repository : pj.repository?.url;
    return String(pj.homepage || repo || '')
      .replace(/^git\+/, '')
      .replace(/^git@([^:]+):/, 'https://$1/')
      .replace(/^git:\/\//, 'https://')
      .replace(/\.git$/, '');
  } catch {
    return '';
  }
};
const notes = [];

// npm
const lockPath = join(root, 'package-lock.json');
const rootPkg = existsSync(join(root, 'package.json')) ? JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) : null;
if (ecosystem !== 'nuget' && existsSync(lockPath)) {
  const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
  if (lock.packages) {
    // The lockfile's licence, else the installed package.json's.
    const licenseAt = (key, meta) => {
      const own = licenseOf(meta);
      if (own) return own;
      const pj = join(root, key, 'package.json');
      try {
        return existsSync(pj) ? licenseOf(JSON.parse(readFileSync(pj, 'utf8'))) : '';
      } catch {
        return '';
      }
    };
    for (const [key, meta] of Object.entries(lock.packages)) {
      if (!key || meta.link) continue;
      const name = meta.name ?? key.slice(key.lastIndexOf('node_modules/') + 'node_modules/'.length);
      if ((meta.dev || meta.devOptional) && !policy.includeDev && !includeNames.has(name)) continue;
      if (!key.includes('node_modules/')) continue; // workspace folders are the project's own code
      let license = licenseAt(key, meta);
      const dir = join(root, key);
      // Platform-specific binaries (os/cpu set) often declare no licence in older lockfiles: they ship under the
      // licence of the package that lists them as an optional dependency (e.g. @esbuild/win32-x64 → esbuild).
      if (!license && (meta.os || meta.cpu)) {
        const parent = Object.entries(lock.packages).find(([k, m]) => k && m.optionalDependencies?.[name]);
        if (parent) license = licenseAt(parent[0], parent[1]);
      }
      add('npm', name, meta.version ?? '', license, licenseFilesIn(dir), homepageOf(dir));
    }
  } else notes.push('package-lock.json is lockfile v1 (no "packages" map): run npm install with npm 7+ to upgrade it.');
} else if (ecosystem !== 'nuget' && rootPkg && Object.keys({ ...rootPkg.dependencies, ...(policy.includeDev ? rootPkg.devDependencies : {}) }).length) {
  // No lockfile: direct dependencies from node_modules only.
  for (const name of Object.keys({ ...rootPkg.dependencies, ...(policy.includeDev ? rootPkg.devDependencies : {}) })) {
    const p = join(root, 'node_modules', name, 'package.json');
    if (!existsSync(p)) {
      notes.push(`${name}: not installed and no lockfile; licence not checked.`);
      continue;
    }
    const meta = JSON.parse(readFileSync(p, 'utf8'));
    add('npm', name, meta.version ?? '', licenseOf(meta));
  }
  notes.push('No package-lock.json: only direct dependencies were checked.');
}

// .NET
const walk = (dir, depth = 0) => {
  if (depth > 8) return [];
  let out = [];
  for (const n of readdirSync(dir)) {
    if (/^(node_modules|\.git|bin|dist|coverage)$/.test(n)) continue;
    const p = join(dir, n);
    let st;
    try {
      st = statSync(p);
    } catch {
      continue;
    }
    if (st.isDirectory()) out = out.concat(walk(p, depth + 1));
    else if (n === 'project.assets.json' || /\.(cs|fs|vb)proj$/.test(n)) out.push(p);
  }
  return out;
};
const dotnetFiles = ecosystem === 'npm' ? [] : walk(root);
const assets = dotnetFiles.filter((p) => p.endsWith('project.assets.json'));
const projects = dotnetFiles.filter((p) => /proj$/.test(p));
if (projects.length && !assets.length) notes.push(`${projects.length} .NET project(s) found but no obj/project.assets.json: run \`dotnet restore\`, then re-run to check NuGet licences.`);
const nugetRoot = process.env.NUGET_PACKAGES || join(homedir(), '.nuget', 'packages');
const seenNuget = new Set();
for (const a of assets) {
  let json;
  try {
    json = JSON.parse(readFileSync(a, 'utf8'));
  } catch {
    continue;
  }
  for (const [key, lib] of Object.entries(json.libraries ?? {})) {
    if (lib.type !== 'package' || seenNuget.has(key)) continue;
    seenNuget.add(key);
    const [name, version] = key.split('/');
    const dir = join(nugetRoot, name.toLowerCase(), version.toLowerCase());
    const nuspec = existsSync(dir) ? readdirSync(dir).find((f) => f.endsWith('.nuspec')) : '';
    let license = '';
    if (nuspec) {
      const x = readFileSync(join(dir, nuspec), 'utf8');
      const expr = /<license\s+type="expression"\s*>([^<]+)<\/license>/i.exec(x);
      const file = /<license\s+type="file"\s*>([^<]+)<\/license>/i.exec(x);
      const url = /<licenseUrl>([^<]+)<\/licenseUrl>/i.exec(x);
      if (expr) license = expr[1].trim();
      else if (url) {
        for (const [re, fn] of URLS) {
          const m = re.exec(url[1]);
          if (m) {
            license = fn(m);
            break;
          }
        }
        if (!license) license = `licenseUrl ${url[1].trim()}`;
      } else if (file) license = `license file ${file[1].trim()}`;
    } else notes.push(`${name} ${version}: not in the NuGet cache (${nugetRoot}); licence not checked.`);
    if (nuspec) add('nuget', name, version, license, licenseFilesIn(dir));
  }
}

// ---------- judge ----------
const exceptionFor = (p) => policy.exceptions.find((e) => glob(e.package, p.name) && (!e.version || e.version === p.version) && (!e.license || e.license === p.license));
const unique = new Map();
for (const p of packages) unique.set(`${p.ecosystem}:${p.name}@${p.version}`, p);
const results = [...unique.values()].map((p) => {
  const cls = classify(p.license);
  const exc = cls === 'allow' ? null : exceptionFor(p);
  return { ...p, class: cls, exception: exc ? exc.reason ?? 'approved' : null };
});
const blocking = results.filter((r) => !r.exception && (r.class === 'deny' || (r.class === 'unknown' && policy.unknown === 'deny')));
const review = results.filter((r) => !r.exception && (r.class === 'review' || (r.class === 'unknown' && policy.unknown !== 'deny')));
const excepted = results.filter((r) => r.exception);
const stale = policy.exceptions.filter((e) => !results.some((r) => glob(e.package, r.name)));

if (opt('notices')) {
  const target = resolve(root, opt('notices'));
  const text = target.endsWith('.txt');
  // Code copied into the repo rather than installed (e.g. generated UI primitives) has no lockfile entry:
  // legal.notices.vendored lists it as { name, license, file, version?, source? } so its notice ships too.
  const vendored = (Array.isArray(config.legal?.notices?.vendored) ? config.legal.notices.vendored : [])
    .filter((v) => v && typeof v.name === 'string' && typeof v.file === 'string' && !/^<.*>$/.test(v.name))
    .map((v) => ({ ecosystem: 'vendored', name: v.name, version: v.version ?? '', license: v.license ?? '', licenseFiles: [resolve(root, v.file)], homepage: v.source ?? '' }));
  const sorted = [...results, ...vendored].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
  const project = typeof config.project === 'string' && !/^<.*>$/.test(config.project) ? config.project : 'This software';
  const rule = '='.repeat(78);
  const out = text
    ? [
        'THIRD-PARTY SOFTWARE NOTICES',
        '',
        `${project} includes the third-party software listed below. Each component is used under its own licence, whose terms and notices follow. Generated by scripts/check-licenses.mjs from the project's lockfile: ${sorted.length} package(s).`,
        '',
      ]
    : ['# Third-party notices', '', `Generated by scripts/check-licenses.mjs from the project's lockfiles. ${sorted.length} package(s).`, ''];
  // A package that ships no licence file can have its upstream text supplied by hand:
  // <legal.notices.overrides, default scripts/notices>/<name, "/" as "__">.txt (record where each came from).
  const overridesDir = resolve(root, typeof config.legal?.notices?.overrides === 'string' ? config.legal.notices.overrides : join('scripts', 'notices'));
  const missingNames = [];
  for (const r of sorted) {
    let bodies = r.licenseFiles.filter((f) => existsSync(f)).map((f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n').trim());
    const override = join(overridesDir, `${r.name.replace(/\//g, '__')}.txt`);
    if (!bodies.length && existsSync(override)) bodies = [readFileSync(override, 'utf8').replace(/\r\n/g, '\n').trim()];
    if (!bodies.length) missingNames.push(r.name);
    const fallback = `No licence text is included in this package. Licence: ${r.license || 'unknown'}${r.homepage ? `; see ${r.homepage}` : ''}.`;
    if (text) {
      out.push(rule, `${r.name} ${r.version}`.trim(), `Licence: ${r.license || 'unknown'}`, rule, '');
      if (bodies.length) bodies.forEach((b) => out.push(b, ''));
      else out.push(fallback, '');
    } else {
      out.push(`## ${r.name} ${r.version}`.trim(), '', `Licence: ${r.license || 'unknown'}`, '');
      if (bodies.length) bodies.forEach((b) => out.push('```', b, '```', ''));
      else out.push(`_${fallback} Add the text by hand before distributing._`, '');
    }
  }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, out.join('\n'));
  if (!flag('json')) {
    console.log(`Wrote ${sorted.length} notice(s) to ${relative(root, target)}.`);
    if (missingNames.length) console.log(`  ${missingNames.length} without a licence text (add ${relative(root, overridesDir)}/<name>.txt from upstream): ${missingNames.join(', ')}`);
  }
}

if (flag('json')) {
  console.log(JSON.stringify({ checked: results.length, blocking, review, excepted, staleExceptions: stale, notes }, null, 2));
  process.exit(blocking.length ? 1 : 0);
}
const quiet = flag('quiet');
const line = (r) => `  ${r.ecosystem === 'nuget' ? '[nuget] ' : ''}${r.name}@${r.version}  ${r.license || '(no licence declared)'}${r.exception ? `  — exception: ${r.exception}` : ''}`;
if (!quiet || blocking.length) console.log(`Licence check: ${results.length} ${policy.includeDev ? '' : 'production '}package(s); ${blocking.length} blocking, ${review.length} to review, ${excepted.length} excepted.`);
if (blocking.length) {
  console.log('\nBLOCKING (deny list, no exception)');
  blocking.forEach((r) => console.log(line(r)));
}
if (!quiet) {
  if (review.length) {
    console.log('\nREVIEW (owner decides; record approval in legal.licenses.exceptions)');
    review.forEach((r) => console.log(line(r)));
  }
  if (excepted.length) {
    console.log('\nEXCEPTED');
    excepted.forEach((r) => console.log(line(r)));
  }
  if (stale.length) console.log(`\n${stale.length} exception(s) match no installed package: remove them: ${stale.map((e) => e.package).join(', ')}`);
  notes.forEach((n) => console.log(`NOTE  ${n}`));
}
if (blocking.length) {
  console.log(`\nRemove or replace the package, or — only with the owner's approval — add { "package", "license", "reason", "approvedBy", "date" } to legal.licenses.exceptions in ${relative(root, cfgPath) || 'scripts/harness.config.json'}. See docs/ai/legal-compliance.md §2.`);
  process.exit(1);
}
if (!quiet) console.log('\nNo blocking licences.');
process.exit(0);
