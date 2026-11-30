/* eslint-disable -- AI harness file, owned by the kit: checked by the kit selftest, not by this project's ESLint config. */
// Core compliance rules, for any stack. IDs match the compliance-audit skill (§D, §E).
// A rule module exports default (config) => ({ line: [...], file: [...], structural?: (path) => boolean }).
//   line rule: { id, level: 'violation' | 'review', applies?(path), when?(ctx), re, skip?, msg }  — checked on added lines
//   file rule: { id, level, applies?(path), check(ctx) => message | null }                       — checked once per changed file
// Add project rules in a separate module and list it in harness.config.json → compliance.rules.

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default (config) => {
  const isTest = (p) => /(\.|_)(test|spec)\.[cm]?[jt]sx?$|(^|[/\\])(__tests__|tests?)[/\\]|\.Tests?[/\\]|(^|[/\\])test_[^/\\]+\.py$|_test\.(py|go)$/.test(p);
  const isCode = (p) => /\.([cm]?[jt]sx?|cs|fs|py|go|java|kt|rb|php|swift|rs)$/.test(p);
  const isJs = (p) => /\.[cm]?[jt]sx?$/.test(p);
  const teams = (config.compliance?.todoTeams ?? []).filter((t) => !/^<.*>$/.test(t));
  const todoOk = teams.length ? `(?!\\((?:${teams.map(escape).join('|')})\\):)` : '';
  const prefixRaw = config.publicEnvPrefix ?? '';
  const prefix = /^<.*>$/.test(prefixRaw) || !prefixRaw ? null : escape(prefixRaw);
  const maxLines = config.compliance?.maxLines ?? 500;

  const line = [
    { id: 'D14', level: 'violation', applies: isCode, re: new RegExp(`\\b(TODO|FIXME)\\b${todoOk}`), msg: teams.length ? `Plain TODO/FIXME → only // TODO(${teams.join('|')}): … for cross-team waits` : 'Plain TODO/FIXME → only // TODO(<team>): … for cross-team waits (set compliance.todoTeams)' },
    { id: 'D15', level: 'review', applies: isCode, re: /\b(localStorage|sessionStorage)\b/, msg: 'Browser storage: allow-listed keys only, never personal data (CLAUDE.md §5)' },
    { id: 'D17', level: 'review', applies: (p) => isJs(p) && !isTest(p), re: /\bconsole\.(log|debug|info|warn|error)\(/, msg: 'console.* in product code → remove; never log tokens, form values or personal data' },
    { id: 'D19', level: 'violation', applies: (p) => !isTest(p), re: /(password|passwd|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*['"`][^'"`\s]{8,}['"`]/i, msg: 'Hard-coded secret-looking value → read it from the environment' },
    { id: 'E1', level: 'violation', applies: isTest, re: /\b(it|test|describe)\.(skip|only)\b|\bx(it|describe)\(|\bf(it|describe)\(|\[(Fact|Theory)\([^)]*Skip\s*=|\[Ignore\]|@pytest\.mark\.skip|t\.Skip\(/, msg: 'Skipped or focused test' },
    { id: 'E2', level: 'violation', applies: isTest, re: /@ts-ignore|@ts-nocheck|eslint-disable|#pragma warning disable|# noqa|# type: ignore/, msg: 'Silenced check → fix the cause' },
  ];
  if (prefix) line.push({ id: 'D17', level: 'violation', applies: () => true, re: new RegExp(`\\b${prefix}\\w*(PASSWORD|SECRET|KEY|TOKEN|PAT)\\b`), msg: `Secret-looking ${prefixRaw}* variable: client-bundled env vars are public` });

  const file = [
    { id: 'D1', level: (c) => (c.isNew ? 'violation' : 'review'), check: (c) => (c.count > maxLines ? (c.isNew ? `${c.count} lines (max ${maxLines}) → split it` : `${c.count} lines: existing debt, don't grow it`) : null) },
  ];

  return { line, file };
};
