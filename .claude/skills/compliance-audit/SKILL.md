---
name: compliance-audit
description: Audit a file, screen, folder or module against CLAUDE.md, docs/ai/05-recipes.md and the templates, using a repeatable search for each check. Use when asked to check compliance, review a screen, or make a file follow the guide, and in diff mode before every commit. It reports; it changes code only when asked.
---

# Compliance audit

This skill checks code against the rules. `CLAUDE.md` says what each rule is; `docs/ai/05-recipes.md` and `docs/ai/templates/` say how to build to it.

Every mechanical check comes with the search that settles it, so two audits of the same file reach the same answer. Run the search; don't judge from memory of the rules. For reviewing a PR, use `pr-reviewer-checklist`, which re-runs this skill's diff mode.

**Rule IDs are shared** with `scripts/compliance-rules.mjs` (the rules `check:compliance` runs). When you add, change or remove a check, change both in the same commit.

**Stack check tables** live beside this file as `checks-<stack>.md` (for example `checks-react.md`, installed by the React pack). Read the one(s) present before auditing.

## Diff mode: before every commit

Required at the end of Stage 3 (`CLAUDE.md` §10), before the commit message is suggested. The search checks are a script; don't repeat them by hand.

1. Run `npm run check:compliance` (or `node scripts/compliance-diff.mjs`). It runs the linter plus every rule in `scripts/compliance-rules.mjs`, on added lines only (a new file counts in full). Fix every violation; "Review" items are raised with the developer, not fixed blindly.
2. If it prints **Needs structural audit**, run the checks a search can't settle (marked *structural* in the stack table) on those files only. Judge only the changed code; skip the fan-out below. If it lists nothing, skip this step.
3. A hit on an unchanged line is existing debt: list it, don't fix it.
4. Raise the Step 3 judgment checks as questions only when step 2 ran; they don't block the commit.
5. Report in the format below, ending with **Clean, ready to commit** or the violations that remain.

## How to run a full audit

### Never stop at the file you were given

1. **The target itself.**
2. **Its API/data module.** Read the target's imports, find the module it uses, and audit that folder too.
3. **Its children:** every component, modal and hook file under the target's folder.
4. **Its tests:** the matching test folder, if one exists.

A "check this screen" request covers all four. If you audited only one file, say so.

### Report format

Group findings by file. Each finding reads:

> **`<file>:<line>` — <rule ID> <rule>.** What's wrong → the fix.

Then two lists:
- **Violations:** a rule is broken and the fix is known.
- **Judgment calls:** raise these with the developer; don't silently "fix" them. This covers everything from Step 3, plus any place where the rule and the surrounding code disagree.

Close with **what you checked and what you didn't.** A clean mechanical pass is not "compliant": Step 3 can't be searched for, and saying so is part of the report.

Existing debt (rules the linter now warns about in old code) is **listed, not fixed**, unless the developer asks. Don't refactor outside the task (`CLAUDE.md` §3).

---

## Step 1: identify the target kind

Use the target-kind table in the stack file (`checks-<stack>.md`). Without one, run §D and §E below.

## Step 2: the mechanical checks

The stack file holds the module, screen and form tables (§A–§C). These apply to every stack:

### §D: Any file

| # | Check | Search | Pass |
| --- | --- | --- | --- |
| D1 | Size | count lines | ≤ `<max lines>` (`CLAUDE.md` §3). New files over it are violations; existing ones are debt — don't grow them |
| D14 | Cross-team waits are marked | `TODO\|FIXME` | Code waiting on another team has `// TODO(<team>): <what is needed; what to remove once it lands>`. A plain `TODO`/`FIXME` is a violation |
| D15 | No personal data in browser storage | `localStorage\|sessionStorage` | Only the allow-listed keys in `CLAUDE.md` §5 |
| D17 | No logging of sensitive data, no secrets in public env | `console\.` (client), `<PUBLIC_ENV_PREFIX>_\w*(PASSWORD\|SECRET\|KEY\|TOKEN)` | 0 hits |
| D18 | No raw HTTP | `fetch\(\|axios` (client) or `new HttpClient\(` (server) outside the shared client | 0 hits |
| D19 | No hard-coded secrets | `(password\|secret\|api[_-]?key\|token)\s*[:=]\s*['"][^'"]{8,}` | 0 hits; config comes from the environment |

### §E: Tests

| # | Check | Search | Pass |
| --- | --- | --- | --- |
| E1 | Nothing skipped or focused | `\.skip\|\.only\|\bx(it\|describe)\(\|Skip\s*=\|@pytest\.mark\.skip` | 0 hits |
| E2 | Nothing silenced | `@ts-ignore\|@ts-nocheck\|eslint-disable\|#pragma warning disable\|# noqa` | 0 hits; fix the cause |
| E3 | Only the boundary is faked | `vi\.mock\(\|jest\.mock\(\|Mock<` | Only the HTTP client / external boundary; any other fake carries a one-line reason, and the thing under test is never faked |
| E4 | Tests query like a user (UI) | `getByRole\|getByLabelText\|getByPlaceholderText` | Present, rather than test ids or class selectors |
| E5 | Location | the path | Under `<test root>/<module>/<feature>/`; shared fixtures in one shared folder |

### §L: Legal (`docs/ai/legal-compliance.md`; judge the hits with `legal-review`)

| # | Check | Search | Pass |
| --- | --- | --- | --- |
| L1 | Copied code keeps its licence | `copyright\s*(\(c\)\|©\|\d{4})\|all rights reserved\|SPDX-License-Identifier\|licensed under the` | Each hit is the project's own header, or allow-listed third-party code with its notice and a register row |
| L2 | Outside sources attributed | `stackoverflow\.com\|gist\.github\.com\|github\.com/.+/(blob\|tree)/` | Code written for the project, or licensed and attributed |
| L3 | No card numbers | 13–19 digits starting 3–6, Luhn-valid, not a processor test card | 0 hits (violation) |
| L4 | Fictional data only | email addresses outside `example.*`/`.test`/`.invalid`; `\d{3}-\d{2}-\d{4}` | Real-looking data replaced by fictional data |
| L5 | Tracking needs consent | analytics/telemetry SDK names (`gtag(`, `@sentry/`, `posthog`, …) | Strictly necessary or consent-gated; in the privacy notice |
| L6 | Cookies listed | `document\.cookie\|Set-Cookie\|Response\.Cookies\.Append` | Strictly necessary or consent-gated; in the cookie notice |
| L7 | No third-party CDNs or font hosts | `fonts\.googleapis\.com\|cdn\.jsdelivr\.net\|unpkg\.com\|cdnjs` | Self-hosted, licence checked |
| L8 | No personal data in logs | a log call naming `email\|phone\|address\|password\|…` | Log ids, not personal data |
| L9 | No dynamic code or raw HTML | `eval\(\|new Function\(\|dangerouslySetInnerHTML\|innerHTML\s*=\|Process\.Start\(\|CSharpScript\.` | None, or sanitised / sandboxed per `legal-program.md` §4.1 |

Dependency licences are checked by `npm run check:licenses`, not by a search.

---

## Step 3: the judgment checks

These can't be searched for. Read the code, answer them, and report them as questions.

- **Simplest thing that works?** Or has it grown generics, indirection or abstraction the rules don't ask for?
- **Does it match the nearest comparable feature** (naming, folder layout, imports, error handling)? Actually open that feature.
- **Is every `TODO(<team>)` honest?** It should mark a real gap in the other team's work. A field-name fallback, a faked id, client-side filtering for a missing endpoint, or a swallowed error is a workaround papering over another team's bug.
- **Is on-demand loading scoped to the real flow?** Look for anything fetched on page load that the user may never open: a filter lookup, modal options, a hidden tab.
- **Does it hold up at phone width,** and is meaning carried by colour alone anywhere?
- **Is anything confidential shown unmasked?** Financial details, ID numbers, credentials.
- **Is the access check only client-side?** If so, say the server must enforce it.
