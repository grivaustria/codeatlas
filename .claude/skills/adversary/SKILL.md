---
name: adversary
description: Red-team a fix or feature and its tests before review — try to break it through access control, identity and ownership, workflow state, business rules, bad input, concurrency, every portal or role, and the test itself. Use after the implementation passes its own tests and before opening the PR.
---

# Adversary

Assume the change is wrong and try to prove it. Stage 4 of `CLAUDE.md` §10, alongside `pr-reviewer-checklist`. Keep this skill identical in every repo.

## Rules of engagement

- Attack **this change** and the code paths it touches. Do not wander into unrelated debt; note it in one line if you see it.
- Every attack is a concrete scenario with inputs and an expected outcome. Where you can, write it as a test and run it. A scenario you only reasoned about is labelled **Not run**.
- Never attack shared or real environments. Local only; no real personal data.
- Report what broke, what held, and what you could not check.

## Attack list

**The test itself**
- Revert the fix (or comment out its key line) and re-run the test: does it fail? If not, the test proves nothing.
- Does the test assert the exact value, status or message, or only that something happened?
- Would it still pass if the code returned the right answer for the wrong reason (a constant, a default, the first row)?

**Identity, access and ownership** (see the risk register)
- Call the endpoint with no token, an expired token, and a token for a different user. Which still succeed?
- Change the id in the route or body to another user's record. Is it read, changed or deleted?
- Send `userId`, an owner id, a status id or a role id in the body. Does the server trust it over the token?
- A low-privilege user calling an admin endpoint: allowed?
- Client: does hiding a button or route stop the action, or only hide it? The server must refuse it.

**Workflow and state**
- Approve, reject or submit twice; act on your own request; act on a request already closed.
- Two actors act at the same time. Which wins? Is the state consistent?
- A record whose required parent, approver or owner is missing or inactive.

**Domain rules** (use `domain-context`; rules there are [CONFIRM])
- Quantities and amounts: zero, negative, fractional, very large; rounding.
- Dates and time: reversed ranges, overlaps, ranges spanning weekends/holidays, midnight and time-zone boundaries, leap days.
- Balances and limits: exceeding what's available; cancelling or deleting after approval (refunded or restored twice?).
- Imports: the same row twice; partial files; a manual entry overlapping an imported one.

**Input and boundaries**
- Empty, very long, Unicode (accents, emoji, right-to-left) and whitespace-only strings; max lengths from the schema; SQL-ish and HTML/script-ish text displayed back.
- Paging: page 0, negative, huge page size (is it capped?), last page, empty result.
- Concurrency: double-submit the form; two tabs editing the same record.

**Every portal, role and screen state** (client)
- Each portal, app mode or role: does the change behave and look right in all of them?
- Loading, empty, error and slow states; session expiry in the middle of the action.
- Keyboard only; narrow width (tablet, mobile rules in `docs/ai/design-guideline.md`).

**Data and persistence** (server)
- Soft-deleted rows: excluded where they should be, restorable where they should be?
- Migration on a database that already has data: does it run, is it idempotent, does it keep user data and grants?
- What is written to logs and audit for this action? Any personal data or secrets?

## Output

```
## Adversary: <change>   (<work-item-ref>)
| # | Attack | How | Result | Severity |
|---|---|---|---|---|
| 1 | Revert fix, re-run test | … | Test fails without fix: OK | — |
| 2 | Other user's id in route | test `…` | **Broke: 200 with another user's data** | HIGH |
| 3 | … | reasoned only | **Not run** | — |

Broke: n · Held: n · Not run: n
```

Every "Broke" becomes a finding for the author: fix it in this change if it is in scope, otherwise raise it as a new work item (with approval, via the tracker skill) and say so in the PR.
