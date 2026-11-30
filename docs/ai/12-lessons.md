# Lessons worth copying

Generic lessons from running this harness on real projects. Project-specific lessons go in `self-improve.md`; promote one here (in the kit) when it would help every project.

## Gates and baselines
- **Measure before baselining.** Run the full suite at least three times (`npm run baseline:measure`) before recording known failures; flaky suites give different counts each run.
- **Re-run unexpected failures serially** (`--no-file-parallelism`, `--runInBand`) before calling them regressions; parallel re-runs reproduce the same flakiness.
- **Count files from the report's file list**, not `describe`/suite counts. Parameterised tests run several times: declaration count ≠ executed count.
- **Gate dependency advisories only when the lockfile changed**; new advisories appear overnight with no code change. Re-baseline those in a separate commit.
- **A baseline entry is a defect to triage, not a fact.** Long-lived "known failures" often hide real bugs.
- **Grep the lint config and compiler settings before saying a rule is enforced.** Add new lint rules at `warn` first when existing code would break them.

## Tests
- **Check mock fields against the real API.** A mock carrying a field the server never returns gives a green test over a broken feature.
- **Every value a cached query depends on goes in its key;** never let a `catch` return the "empty" answer.
- **In-memory databases don't enforce every constraint.** Green on InMemory/SQLite-in-memory is not green on the real database.
- **A comment claiming a check is not the check.** Read the line after "// ownership guard".

## Git and worktrees
- **Work in a worktree** so the developer's main folder is never disturbed.
- **Triage on the base branch in a separate worktree,** never with `git stash` (the stash is shared across worktrees).
- **Cherry-pick rather than rebase** branches that contain merge commits onto a release candidate.
- **`git check-ignore` can match a negation;** confirm with `git status --short --ignored -- <path>`.
- **Read a procedure from the newest branch that has it** (`git show <branch>:docs/...`), not from an old checkout.
- **Search git history for deleted projects** before marking an unexplained port or target as unknown.

## Windows
- **Run JS test runners from PowerShell with an upper-case drive letter.** Git Bash `/c/...` paths and lower-case `c:\` can load the runner twice ("0 tests, every file failed"). Treat "every file failed" as environment first.
- **Run renames from the repo root;** a shell sitting inside a folder blocks `git mv` on Windows.
- **Git Bash rewrites `rev:path` arguments** that look like paths (`git show origin/x:docs/a.md`). Set `MSYS_NO_PATHCONV=1` or use PowerShell.
- **Proto/route path case matters on Linux CI** even when Windows builds pass.

## Docs and data
- **Name the parts of a template NOT to copy** when you choose one.
- **Verify catalog/status docs against the live route map** before saying a feature is unavailable.
- **Never name a real person in docs, fixtures, templates or screenshots;** use roles. Check a doc for names before editing around it.
- **A PR template is shared text:** reviewer lists, module lists and org URLs in it are project data — keep them out of reusable kits.

## Tracker and PRs
- **One approval = one write.** Approval for a push does not cover a tracker comment.
- **Upload images to PR tools as raw bytes;** some CLIs base64-encode `@file` bodies and the image shows broken. Verify by re-downloading and comparing hashes.
- **Rewrite git's `# Conflicts:` block** in merge messages; some PR UIs render `#` lines as headings.
