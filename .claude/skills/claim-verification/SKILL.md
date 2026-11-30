---
name: claim-verification
description: Require proof before stating a fact — a command and its output, or a file and line. Use before writing "confirmed", "verified", "none", "all", "every", "always", "never", "fixed", "passes", or any count, in a spec, review, PR description, doc or chat.
---

# Claim verification

The harness rule: **cite files and lines for every claim; re-run every count with one direct command before it goes anywhere.** Keep this skill identical in every repo.

## The rule

Before you state a fact, you must be able to show **one** of:
- a command you ran in this session and its output, or
- a `path:line` you opened in this session that shows it.

If you cannot, either check it now or say it is unverified: mark it `[INFERRED]` in a document, or "not verified" in chat. Never round an inference up to a fact.

## Words that need proof

| You want to write | You need |
|---|---|
| "confirmed", "verified", "works", "fixed" | The test or command that shows it, run after the last change |
| "all tests pass", "no regressions" | `check:all` output from this session, on this commit |
| "none", "no other", "never", "nowhere" | A search that would have found one, with its scope stated (which repo, which folders, what pattern) |
| "all", "every", "always" | The list it covers, or a count from a command |
| A number ("42 migrations", "7 failures") | The exact command that produces it, re-run now |
| "X calls Y", "X is used by Y" | `path:line` of the call |
| "this is safe", "no personal data" | What you checked, and what you did not |

## Habits that prevent wrong claims

- **Counts:** anchor patterns to live code; exclude comments, build output (`dist/`, `bin/`, `obj/`), vendored deps (`node_modules/`), and tests if the claim is about product code. Report active vs commented-out separately.
- **Attribute counts are not executed counts:** parameterised tests (`it.each`, `[Theory]`, `@pytest.mark.parametrize`) run several times, so counting declarations undercounts the tests that run.
- **A comment is not code:** verify the statement after a comment that claims a check (a "// ownership guard" comment with no guard below it).
- **Per action, not per class:** authorization and similar checks can differ between methods in one file.
- **Branch and commit:** say which branch and commit a measurement came from. The default branch, a release branch and a release candidate can differ.
- **Sub-agent and document numbers are claims too.** Re-run them before repeating them.
- **When a finding overturns a statement,** search `CLAUDE.md` and `docs/ai/` for the old claim and fix every copy in the same step.

## In practice

Write the evidence next to the claim, briefly:

> All 12 projects target `net8.0` (`git ls-files '*.csproj' | xargs grep -h '<TargetFramework>' | sort | uniq -c` → 12).

> Not verified in a browser: focus order in the modal.
