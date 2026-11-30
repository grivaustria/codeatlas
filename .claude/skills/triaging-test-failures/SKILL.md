---
name: triaging-test-failures
description: Classify a test failure before anyone tries to fix it — regression from this change, known baseline failure, flaky, environment, or a wrong test — using the gates baseline. Use whenever check:all, a test run or a QA case fails and the cause is not yet proven.
---

# Triaging test failures

Classify first, fix second. Fixing the wrong thing (or "fixing" a test to hide a regression) is the costliest mistake. Keep this skill identical in every repo.

## Step 1: collect

- The exact test name(s), file, and the first error line with its stack location.
- Branch, commit, and whether the working tree has uncommitted changes.
- How it was run (full suite, one file, `check:all`) and on which machine, OS and runtime version (compare with the pinned version in `CLAUDE.md` §2).

## Step 2: classify

| Class | How to tell | What to do |
|---|---|---|
| **Known failure** | Listed in `scripts/gates-baseline.json` (`tests.knownFailures`) | Not yours. Do not fix it as a drive-by. Leave it listed. |
| **Flaky** | Passes when re-run on its own with no code change, serially (Vitest: `npx vitest run <file> --no-file-parallelism`; Jest: `--runInBand`). Often listed in `tests.knownFlaky` (documentation only). | Not a regression. If not yet listed, add it to `knownFlaky` in a separate commit and say so in the PR. Do not add sleeps or loosen timeouts inside a feature change. |
| **Environment** | Fails before any test logic: package restore errors, wrong runtime/SDK version, missing dev certificate or env value, port in use, database not migrated, network. | Fix the environment, not the code. Note it in `self-improve.md` if it will bite others. |
| **Regression** | Fails consistently on this branch, passes on the base branch. Check the base in a separate clean worktree (`git worktree add ../triage-base <base-branch>`, run the same test there, then `git worktree remove ../triage-base`). Do not use `git stash` for this: the stash is shared across worktrees. | Your change broke it. Fix the code, not the test, unless the test encoded behaviour the spec deliberately changes. |
| **Wrong test** | The test asserts behaviour the spec intentionally changes, or depends on order, time, locale or real dates. | Change the test only with the spec as justification, and say so explicitly in the PR. A reviewer must agree. |

Prove the class: the command you ran and its result. "Probably flaky" is not a classification.

## Step 3: act

- **Regression:** go back to the spec; if it is a defect, the failing test is now your reproduce-first test.
- **Known failure now passing:** remove it from `gates-baseline.json` in the same PR (the gate tells you).
- **Never** add a new entry to `knownFailures` to make a gate pass, never skip a test (`.skip`, `[Fact(Skip=…)]`, `@pytest.mark.skip`) inside a feature change, and never weaken an assertion.

## Stack notes

- **Run one test:** Vitest `npx vitest run <path> -t "<name>"`; Jest `npx jest <path> -t "<name>"`; .NET `dotnet test <Project> --filter "FullyQualifiedName~<Name>"`; pytest `pytest <path> -k "<name>"`.
- **Windows:** run JS test runners from PowerShell with an upper-case drive letter. Git Bash `/c/...` paths or a lower-case `c:\` can load the runner twice ("0 tests, every file failed"). Treat "every file failed" as Environment first.
- **In-memory databases** (EF InMemory, SQLite in-memory) do not enforce every constraint, foreign key or transaction: a test that passes there can fail on the real database, and the reverse.
- **UI tests:** read the failure for ambiguous queries ("Found multiple elements") and un-awaited async updates. Check whether a test depends on another file's state.
- **A QA case failing in a test environment:** reproduce it locally as a test first; if you cannot, classify it Environment (data or configuration) and say what differs.

## Output

```
| Test | Class | Evidence (command → result) | Next step |
|---|---|---|---|
```
