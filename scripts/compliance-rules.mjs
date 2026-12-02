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
  // §L Legal (docs/ai/legal-compliance.md). Mostly "review": a person decides; L3 (card numbers) blocks.
  const luhn = (digits) => {
    let sum = 0;
    for (let i = 0; i < digits.length; i += 1) {
      let d = Number(digits[digits.length - 1 - i]);
      if (i % 2 === 1) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
      sum += d;
    }
    return sum % 10 === 0;
  };
  // Processor test cards (Stripe, Adyen, Braintree, PayPal docs) are fine in tests; add others in legal.testCards.
  const testCards = new Set(['4242424242424242', '4000056655665556', '4111111111111111', '4012888888881881', '4000000000000002', '4000000000009995', '4000000000000077', '5555555555554444', '5200828282828210', '5105105105105100', '2223003122003222', '378282246310005', '371449635398431', '6011111111111117', '6011000990139424', '3056930009020004', '36227206271667', '3566002020360505', '6200000000000005', ...(config.legal?.testCards ?? [])]);
  const cardNumber = {
    test: (l) =>
      [...l.matchAll(/(?<![\w.-])[3-6]\d{3}(?:[ -]?\d){9,15}(?![\w.-])/g)].some((m) => {
        const d = m[0].replace(/[ -]/g, '');
        return d.length >= 13 && d.length <= 19 && luhn(d) && !testCards.has(d);
      }),
  };
  const realEmail = /[\w.+-]+@(?!(?:[\w-]+\.)*(?:example|test|invalid|localhost)\b)(?!(?:[\w-]+\.)*(?:example\.(?:com|org|net))\b)[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b/i;
  line.push(
    { id: 'L1', level: 'review', applies: isCode, re: /copyright\s*(\(c\)|©|\d{4})|©\s*\d{4}|all rights reserved|SPDX-License-Identifier|licensed under the|permission is hereby granted/i, msg: 'Licence/copyright notice: copied code? Licence must be allow-listed, notice kept, source recorded in registers (legal-compliance §1)' },
    { id: 'L2', level: 'review', applies: isCode, re: /stackoverflow\.com|stackexchange\.com|gist\.github\.com|github\.com\/[\w.-]+\/[\w.-]+\/(blob|tree)\/|codepen\.io|jsfiddle\.net/i, msg: 'Code from an outside source? Answer-site code is CC BY-SA; check the licence and attribute, or write your own (legal-compliance §1)' },
    { id: 'L3', level: 'violation', applies: (p) => !/\.(css|scss|less|svg)$/.test(p), re: cardNumber, msg: 'Card-number-like value (Luhn-valid): never store or hard-code card data; use processor tokens and test cards (legal.testCards) (legal-compliance §5)' },
    { id: 'L4', level: 'review', applies: isCode, re: { test: (l) => realEmail.test(l) || /(?<!\d)(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?!\d)/.test(l) }, skip: /noreply|no-reply|@(?:users\.noreply\.)?github\.com|git@/i, msg: 'Real-looking personal data (email / ID number): use fictional data and @example.com in code, fixtures and seeds (legal-compliance §4.2)' },
    { id: 'L5', level: 'review', applies: isCode, re: /googletagmanager|google-analytics|\bgtag\(|\bfbq\(|connect\.facebook\.net|hotjar|mixpanel|@segment\/|cdn\.segment\.(com|io)|amplitude|clarity\.ms|posthog|fullstory|logrocket|@sentry\/|datadoghq|newrelic|applicationinsights|@vercel\/analytics/i, msg: 'Tracking/telemetry: consent before loading (if not strictly necessary), privacy notice entry, processor agreement (legal-compliance §4.2 rule 8–9)' },
    { id: 'L6', level: 'review', applies: isCode, re: /document\.cookie|\bSet-Cookie\b|\bres\.cookie\(|cookies\(\)\.set|\bCookies\.set\(|Response\.Cookies\.Append|AppendCookie|new HttpCookie\b|CookieOptions\b/, msg: 'Cookie: strictly necessary, or set only after consent? List it in the cookie notice (legal-compliance §4.2 rule 9)' },
    { id: 'L7', level: 'review', applies: (p) => isCode(p) || /\.(css|scss|html)$/.test(p), re: /fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|stackpath\.bootstrapcdn|maxcdn\.bootstrapcdn/i, msg: 'Third-party CDN/font: sends visitor IPs to a third party; self-host it and check its licence (legal-compliance §3)' },
    { id: 'L8', level: 'review', applies: (p) => isCode(p) && !isTest(p), re: /\b(log(ger)?|_logger|console|Log)\s*\.\s*\w+\s*\(.*\b(e-?mail|phone|mobile|ssn|passport|birth|dob|address|card(number)?|iban|password|salary|diagnos\w*|national-?id)\b/i, msg: 'Personal data in a log call: log ids, not personal data (legal-compliance §4.2 rule 6)' },
    { id: 'L9', level: 'review', applies: isCode, re: /\beval\(|new Function\(|dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML\(|document\.write\(|CSharpScript\.|Assembly\.Load(From|File)?\(|Process\.Start\(|child_process|\bvm\.run/i, msg: 'Dynamic code or raw HTML: never run user code in the server process; sanitise or sandbox (legal-program §4.1)' },
  );
  if (prefix) line.push({ id: 'D17', level: 'violation', applies: () => true, re: new RegExp(`\\b${prefix}\\w*(PASSWORD|SECRET|KEY|TOKEN|PAT)\\b`), msg: `Secret-looking ${prefixRaw}* variable: client-bundled env vars are public` });

  const file = [
    { id: 'D1', level: (c) => (c.isNew ? 'violation' : 'review'), check: (c) => (c.count > maxLines ? (c.isNew ? `${c.count} lines (max ${maxLines}) → split it` : `${c.count} lines: existing debt, don't grow it`) : null) },
  ];

  return { line, file };
};
