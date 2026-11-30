# From work item to pull request

> Written <YYYY-MM-DD>. Owner: <owner>. Update when: the branch flow, the test commands, the PR template or the PR tooling changes. In a multi-repo system, keep this identical in every repo and change them together.

Every step from picking up a work item to an open PR, in order, with the trap we hit at each step. It links to the rules rather than repeating them: `CLAUDE.md` §10 (stages), [04-delivery-handover.md](04-delivery-handover.md) (commit, status update, PR, RCA) and the `compliance-audit` skill. The AI commits, pushes or opens a PR only when the developer asks.

## 0. Before you start

- Ask for the **work item** and the **design doc / ERD** ([04-delivery-handover.md](04-delivery-handover.md) §0).
- Check `docs/ai/plans/` for a plan covering the same work. Never use or delete a plan without the developer.
- For a defect: **root cause first** and a failing test before the fix (`CLAUDE.md` §10).

## 1. Branch, in a worktree

- Update the base first: `git fetch origin`.
- Create the work branch **in a worktree**. Never check out a branch in the developer's main folder; they may have uncommitted work there.
  ```bash
  git worktree add ../<repo>.worktrees/<topic> -b <branch-pattern>/<topic> origin/<base-branch>
  ```
- Install dependencies in the new worktree (`npm ci`, `dotnet restore`, …). Copy local env files into it yourself only if the developer does it or asks; the AI never reads them.

## 2. Implement

- Make the smallest change that meets the spec. Follow `CLAUDE.md` §3–4, the recipes and the design guideline.
- **Missing API field:** change the API contract instead of adding a client-side lookup or a workaround (e.g. return the related record's id on the list item, rather than the form fetching it separately).

## 3. Test

- Run the tests for the area while working, and the full suite before a PR.
- **Windows:** run JS test runners from PowerShell with an upper-case drive letter. Under Git Bash the `/c/...` path can load the runner twice, and every file fails ("0 tests, every file failed").
- `check:all` is the gate; run it and keep its summary for the PR.

## 4. Triage every failure before fixing anything

Suites are often flaky under load: two runs of the same commit can give different failure counts. Triage each failing file (`triaging-test-failures`):

1. **Re-run the file alone,** serially, on your branch. If it passes, it is flaky.
2. **If it still fails, run it on the target branch** in a detached worktree:
   ```bash
   git worktree add --detach ../<repo>.worktrees/target-baseline origin/<target-branch>
   ```
   Install dependencies there, then run the same file. If it fails there too, it was already broken on the target.
3. **Only a file that fails alone on your branch and passes on the target is yours to fix.** Fix it, then re-run.
4. Remove the baseline worktree afterwards: `git worktree remove --force <path>`.

Report the counts for all three groups. Never weaken, skip or delete a test to make it pass; updating a fixture to match a new contract field is not weakening.

## 5. Compliance

- `npm run check:compliance` (`-- --base <target>` for a whole branch).
- `compliance-audit` diff mode on the files it lists.
- A hit on a line you didn't change is existing debt: list it, don't fix it.

## 6. Commit

- Message format: [04-delivery-handover.md](04-delivery-handover.md) §2. `.md`-only commits use `docs(ai-harness): …`.

## 7. Combining branches onto a release candidate (when asked)

1. Create the combined branch from the release candidate, in a worktree.
2. For each source branch, check first whether it is already in: `git merge-base --is-ancestor <source> <rc>`. If it is, skip it.
3. **RC is an ancestor of the source:** a fast-forward is enough.
4. **Otherwise cherry-pick the missing commits.** Don't rebase a branch that contains merge commits: rebase flattens the merges and replays conflicts that were already resolved.
5. Re-run the **full** suite and triage (§3–4) on the combined branch. Code merged from different branches can break tests that pass on each branch alone.

## 8. Merge commit messages

- Git leaves a `# Conflicts:` block in a merge message, and some PR UIs render each `#` line as a heading.
- Before committing a merge, rewrite the block as plain text:
  ```
  Conflicts resolved:
  - path/to/file.ts
  ```
- **Already pushed:** rewrite only with the developer's OK: back up the branch, rewrite the messages, check the tree is unchanged (`git rev-parse <old>^{tree}` equals `HEAD^{tree}`), push with `--force-with-lease=<branch>:<old-hash>`.

## 9. Test-results screenshot (optional)

Copy [`templates/test-results-screenshot.html`](templates/test-results-screenshot.html) to a temp folder and fill in every `{{...}}` from this branch's real runs:

- **Title and meta line:** branch, commit, how it sits on the target, runner and runtime versions, OS, date.
- **Dark block:** the test command, then the exact summary lines it printed, then each failing test file, indented.
- **Check / Result table, in this order:** the full suite; the tests this PR added or changed; one row per triage group from §4 (flaky; already failing on the target, "not from this PR"); `check:compliance`; **New failures from this branch**, in bold, last.
- No test names or data that carry personal information.
- Screenshot it with [`templates/test-results-screenshot.cjs`](templates/test-results-screenshot.cjs) (Playwright) and save `test-results-<shorthash>.png`. Open the PNG and check it before uploading.

## 10. Push

- `git push -u origin <branch>` (asks for approval: `.claude/settings.json`).
- Never force-push without the developer's OK. When they agree, use `--force-with-lease`.

## 11. Create the PR

**Always check for merge conflicts first.** Every time, before opening a PR, do a trial rebase of the source branch onto the target in a throwaway worktree:

```bash
git fetch origin
git worktree add --detach ../<repo>.worktrees/conflict-check origin/<branch>
cd ../<repo>.worktrees/conflict-check
git merge-base --is-ancestor origin/<target> HEAD && echo "up to date: no conflicts"
git rebase origin/<target>                     # stops at the first conflicting commit
git diff --name-only --diff-filter=U           # the files that conflict
git rebase --abort; cd -; git worktree remove --force ../<repo>.worktrees/conflict-check
```

- **No conflicts:** open the PR.
- **Conflicts: resolve them by rebasing, not with a merge commit.** Tell the developer which files conflict and why, and resolve them only when they ask. In a worktree, back up the branch (`git branch backup/<branch>-<shorthash> origin/<branch>`), then `git rebase origin/<target>`, resolving each commit as it stops. Run the full suite again (§3–4). Then push with `git push --force-with-lease=<branch>:<old-hash> origin HEAD:<branch>`. The developer's request to resolve by rebase is their OK for this force push (§10). Rebasing flattens merge commits, so if the branch contains any, ask the developer before rebasing (§7).
- **The target holds the same commits under different hashes** (rebased or cherry-picked): `git cherry -v origin/<branch> origin/<target>` marks each one `-`, and the rebase skips them ("skipped previously applied commit"). If `git rev-parse origin/<target>^{tree}` equals the tree of a commit already in the branch, the target adds nothing, so the rebased tip must have the same tree as before: `git rev-parse HEAD^{tree}` equals `git rev-parse origin/<branch>^{tree}`. Check this before pushing.
- **After creating the PR,** check that it is mergeable. `UNKNOWN` means GitHub is still computing; ask again a moment later.

Put the title and description in a UTF-8 file so newlines survive; keep it within the length limit (§4 of the hand-over doc).

**GitHub (`gh`)**
```bash
gh auth status                                   # the developer runs `gh auth login` once
gh pr create --base <target> --head <branch> --title "<ref> <title>" --body-file pr.md
gh pr view --json url,baseRefName,body           # verify target and description
gh pr view --json mergeable,mergeStateStatus     # must not be CONFLICTING
```
Images: GitHub has no API for PR-description attachments. Commit evidence images to the branch (e.g. `docs/evidence/`) or drag them into the web editor; link the result in the description.

**Azure DevOps (`az`)**
```bash
az login --allow-no-subscriptions --use-device-code   # the developer completes the sign-in
az devops configure --defaults organization=https://dev.azure.com/<org> project="<project>"
az repos pr create --source-branch <branch> --target-branch <target> --title "<title>" --description @pr.md
az repos pr show --id <prId> --query mergeStatus      # must not be "conflicts"
```
Images: upload as a PR attachment **as raw bytes** (`Invoke-RestMethod -InFile <png> -ContentType application/octet-stream` to `.../pullRequests/<id>/attachments/<file>.png`); `az rest --body @file.png` base64-encodes it and the image shows broken. Get the token with `az account get-access-token` into a variable and never print it. Download the attachment again and compare its hash.

Never read a PAT or token from `.env*` for this, not even through a script; use the CLI login session.

## 12. Every new push refreshes the evidence

After **each** push to a branch with an open PR:

1. Re-run the full suite on the new tip and triage again (§3–4). If a new failure appears that the target doesn't have, stop and report it.
2. Make a **new** screenshot for the new short hash; keep the old ones.
3. Add a PR comment: "Test results for `<shorthash>` (<date>)", the image, one line with counts and verdict.
4. Point the description's image link at the newest screenshot and update its counts line.

## 13. Merge the PR (only when the developer asks)

The merge method is `merge.method` in `scripts/harness.config.json` (`rebase` by default: the target keeps the branch's commits as a straight line, no merge commit). The `guard-bash` hook blocks any other method.

- **Before merging:** the PR is mergeable and every required check passed (`gh pr checks <n>`; Azure DevOps: the PR's policies).
- **GitHub:** `gh pr merge <n> --rebase` (or `--squash` / `--merge` to match the setting). Delete the branch only when the developer asks.
- **Azure DevOps:** `az repos pr update --id <n> --status completed --merge-strategy rebase` (`squash`, or `noFastForward` for `merge`).
- **Enforce it on the remote too (once per repo, with the developer's OK; it changes repo settings):**
  - GitHub: `gh repo edit <owner>/<repo> --enable-rebase-merge --enable-merge-commit=false --enable-squash-merge=false` (swap the flags for another method), so the web UI offers only that button.
  - Azure DevOps: a branch policy on the target that limits merge types to the chosen one.

## 14. Clean up

- Remove temporary worktrees with `git worktree remove`.
- **Prunable worktrees** (folder gone): remove one only when its branch's work is in the combined branch — check with `git cherry <combined> <branch>`; list anything missing and let the developer decide.
- Delete local backup branches only when the developer confirms; give them the last commit hashes first.
- Give the developer the status update ([04-delivery-handover.md](04-delivery-handover.md) §3).
