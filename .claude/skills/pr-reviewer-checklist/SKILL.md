---
name: pr-reviewer-checklist
description: Review a branch or pull request against the AI harness rules — spec met, reproduce-first evidence genuine, CLAUDE.md what-not-to-do and do-not-touch rules, migrations, API contracts, auth, personal data, secrets, design guideline, and check:all results. Use before opening a PR and when reviewing someone else's.
---

# PR reviewer checklist

Stage 4 of `CLAUDE.md` §10. The reviewer is never the author. Keep this skill identical in every repo; skip the stack sections that don't apply.

## How to run it

1. Get the diff: `git diff <base>...HEAD` where `<base>` is the branch the PR targets. List changed files with `--stat`.
2. Read the spec in the work item (tracker skill `get`) and the PR description.
3. Walk every section below. For each finding cite `path:line`. Check, don't assume: open the file.
4. Report with the format at the end. Do not approve your own work.

## Checklist

**Spec and scope**
- Every success criterion in the spec is met, and each has a test or a scripted check.
- Nothing outside the spec changed (no drive-by refactors, renames or reformatting; `CLAUDE.md` §3).
- References present: the work-item reference in commits; requirement or QA IDs in the PR when they apply.

**Reproduce-first (defects)**
- A test reproduces the defect, and the PR shows it **failing before** the fix and **passing after**, unchanged.
- The failure before the fix was the defect's symptom, not a compile error or an unrelated assertion.
- The PR description has a root cause analysis (`docs/ai/04-delivery-handover.md` §5) whose root cause matches the failing test and whose resolution matches the diff, on the correct side (client or server).
- No assertion was weakened, skipped, deleted or loosened (`toBeTruthy` replacing an exact value, a removed test, `.skip`, a broader `catch`).
- No entry was added to `scripts/gates-baseline.json` to hide a new failure.

**Gates**
- The `check:all` summary in the PR description shows "No regressions". Re-run it rather than trusting the author's run when you can.
- If a baseline entry was removed (a known failure fixed), that test really passes now.

**Security and personal data** (`CLAUDE.md` §5; risk register)
- No secret value added anywhere; new secrets go to the secret store / environment variables, named in `.env.example` without values.
- No new logging of request/response bodies, DTOs, tokens, passwords or personal data.
- Identity comes from the token, never from the body or query; record-by-id endpoints check the caller may see the record.
- Server: every new endpoint requires authentication; any anonymous endpoint has a justification note.
- Client: no personal data in `localStorage`/`sessionStorage`; no `console.*`; no secret in a client-bundled env var (`<PUBLIC_ENV_PREFIX>_*`); client-side checks not presented as security.

**Legal: licences, copyright, privacy** (`docs/ai/legal-compliance.md`; run `legal-review` when any line applies)
- `npm run check:licenses` has no BLOCKING package (re-run it); every new REVIEW licence has the owner's recorded exception.
- No copied code, text or media without an allow-listed licence, its notice, and a *Third-party code and assets* register row (`L1`, `L2` hits explained). No licence notice removed.
- New personal-data fields have an inventory row (purpose, basis, retention); fixtures and seeds use fictional data (`L4`); no card data (`L3`).
- No tracking, analytics, non-essential cookies or third-party fonts/CDNs without consent gating and owner approval (`L5`–`L7`).
- No user-supplied code executed in the server process; raw HTML sanitised (`L9`).
- Legal text is a marked draft; nothing in the PR claims the product "is compliant".

**Server specifics** (skip if not applicable)
- Migrations: new files only; no edit to an applied migration or a hand-edited model snapshot; seeds idempotent; no reseed that wipes user data or grants (run `ef-migration-guard` or your stack's equivalent).
- API contracts (OpenAPI, protobuf, GraphQL): additive changes only; removed fields reserved/deprecated, never renumbered or repurposed; exact path case.
- Errors mapped to safe messages; no raw exception messages to clients.
- Lists page and filter in the database.
- No package or framework version changes unless the story is about them; the pinned runtime file untouched.

**Client specifics** (skip if not applicable)
- Routes and labels unchanged, or changed together with a redirect/legacy-route entry.
- API calls through the shared client and the module pattern (`CLAUDE.md` §4); no raw HTTP or whole-table loads in new code.
- UI follows `docs/ai/design-guideline.md` (run `ui-review`).
- New env variables listed in `.env.example`.
- A new screen or API module matches `docs/ai/templates/`. `check:compliance -- --base <target branch>` reports no violations (re-run it), and the files it lists under "Needs structural audit" pass `compliance-audit` diff mode.

**Docs and lessons**
- If the change makes a statement in `CLAUDE.md` or `docs/ai/` wrong, the doc is updated in the same PR.
- A `self-improve.md` entry if something surprising happened; safety lessons also in `CLAUDE.md`.

## Output

```
## Review: <branch or PR> → <target>   (<work-item-ref>)
| Area | Result | Evidence |
|---|---|---|
| Spec and scope | OK / n findings | … |
| Reproduce-first | OK / n findings / n/a (not a defect) | before/after runs: … |
| Gates | OK / … | check:all summary: … |
| Security and personal data | … | … |
| Legal (licences, copyright, privacy) | … | check:licenses: … |
| Server or client specifics | … | … |
| Docs and lessons | … | … |

### Findings
| Severity | Location | Rule | Finding | Suggested fix |

Not checked: <list, with why>

Verdict: Block (any HIGH) | Needs changes | Approve
```

HIGH: a security or personal-data issue, a denied dependency licence without an exception, copied code or media without an allowed licence and notice, a card number, tracking before consent, user code executed in the server process, a weakened test, a missing reproduce-first test for a defect, a regression in `check:all`, an edited applied migration. Never mark something checked that you did not open.
