# Delivery hand-over: commit message, status update, PR description, RCA

> Written <YYYY-MM-DD>. Owner: <owner>. Update when: the module list, the PR template or the status-update format changes. In a multi-repo system, keep this procedure identical in every repo and change them together.

This is the procedure the AI follows at the end of a story or defect. Each step produces text in chat for the developer to copy. The AI commits or pushes only when the developer asks, and never opens a PR or writes to the tracker without permission (one approval = one write). The steps from story to PR, in order: [06-story-to-pr.md](06-story-to-pr.md).

## 0. Before planning

Ask the developer whether there is an **existing work item** and/or a **design doc / ERD**. Both are optional, but always ask.

- A work item gives the reference for the commit footer and the PR title. Never guess it, take it from an old PR or leave the placeholder in.
- A design doc / ERD is read before designing types and API modules. Saved designs are in [`erd/`](erd/README.md), one file per module; versions and dates live only in [`erd/CHANGELOG.md`](erd/CHANGELOG.md), whose newest entry is the **Last updated** date.
  - **Freshness:** the saved designs are stale when **Last updated** is more than **<N> days** before today.
  - **No design provided:** use the module's file in `erd/` only if it is fresh. If it is stale, don't use it: tell the developer it is stale (give the date) and to get it refreshed. If the module has no file there, say so. Never invent the schema.
  - **The developer provides a design:** compare it with the saved file for the tables the task touches, even if the saved copy is stale (say so). If they differ, list every difference in one table and ask what to do before designing. Do not pick one yourself.

    | # | Table | Item | Saved (`erd/<file>.md v<x.y>`) | Provided | Type |
    |---|---|---|---|---|---|

    Type is one of: missing or extra table, missing or extra column, naming, key (PK/FK/UQ), relationship, lookup value. The developer's options: use the provided design for this task only; update `erd/` to match it (a separate `docs(ai-harness)` commit recording a new set in `erd/CHANGELOG.md`); or keep the saved one.
  - Either way the design is intent: check it against the server code, which wins where they differ (`CLAUDE.md` §9).

### When the story and the design disagree

Neither wins by default. Do not write the spec until the developer has resolved every mismatch.

| # | Item | Work item | Design | Current code | Type | Impact |
|---|---|---|---|---|---|---|

Type is one of: naming, missing or extra field, relationship or cardinality, business rule. "Current code" cites `file:line`. A business-rule mismatch goes to the owner or domain expert; never invent a rule. Record each resolution in the spec's Constraints or Out of scope; a lasting choice also goes in the decision register ([registers.md](registers.md)).

## 1. When each step fires

| When | The AI gives the developer |
|---|---|
| Work is done, `check:compliance` and any structural audit are clean, and the developer is about to stage | A suggested commit message (§2) |
| After the commit is made | The status update for the work item (§3) |
| The developer permits the push | The PR description (§4) |
| A bug fix is done, in the reply that reports it | The root cause analysis (§5), carried into the status update and PR |

## 2. Commit message

**Story:**
```
feat(<module>): <changes-performed>

<work-item-ref>
```

**Bug:**
```
fix(<module>): <changes-performed>

<work-item-ref>
```
<!-- Some projects put the defect ID in the subject instead, e.g. "[<BUG-ID>](<module>): …". Pick one and delete the other. -->

**Docs/harness only** (every staged file is `.md`, e.g. `CLAUDE.md`, `docs/ai/`, skills):
```
docs(ai-harness): <what-was-added>
```
- Use it only when the commit contains nothing but `.md` files. If any other file is staged, use the story or bug format.
- `<changes-performed>`: what changed, in plain words (e.g. `invoice list - filter by status on the server`).
- The work-item footer (`#123` closes nothing by itself on GitHub; `AB#123` links on Azure Boards). Leave it out only when there is no work item.
- AI attribution trailers (`Co-Authored-By`, "Generated with"): <allowed | not allowed> — `CLAUDE.md` §1.

| Code | Module |
|---|---|
| `<code>` | <module name> |
| `sys` | System / cross-cutting |

## 3. Status update

Fill this in for the work item, as one fenced markdown block. Fill it from the branch's commits and working tree, not from memory. Prefix `<FE|BE|…>` by repo.

- **Status:** `Ongoing` or `Done`.
- **Completed:** what a tester can see, in plain words, one line each.
- **Blockers:** open `TODO(<team>)` items, dependencies and decisions still needed, each naming who it waits on; "None" when there are none.
- **Testing steps:** start from the menu path; include at least one edge case.
- **Test counts:** only from a run made for the update (`claim-verification`).
- No real personal data in examples or screenshots.
- **Bug:** add the Root Cause Analysis block (§5); leave it out for a story.

```markdown
# <FE|BE> - <Feature name>
**Status**: Ongoing

## What has been completed
- <What the user can now do, one line each>
- Tests updated and added (<areas>); all <N> <feature> tests pass.

## Root Cause Analysis
**The issue:** <what the user saw>
**Root cause:** <why it happened>
**Resolution:** <what was changed, and on which side>

## Blocker / Challenges
- <Open dependency, placeholder value or decision needed, and who it is waiting on>

## For Testing (Step-by-Step)
1. Head to <Menu> > <Screen>.
2. <Action>; <expected result>.
3. <Edge case>; <expected message or state>.
```

## 4. PR description

Use the repo's PR template (`.github/pull_request_template.md` or `.azuredevops/pull_request_template.md`), **<N> characters or fewer** (some PR tools truncate, e.g. at 3,500), as one fenced markdown block. Fill it from the branch's commits; tick only what applies.

- **Merge conflicts:** always check for them before opening the PR, and check that the opened PR is mergeable ([06-story-to-pr.md](06-story-to-pr.md) §11).
- Title: the work-item reference and title; ask the developer if not known.
- Append the `check:all` summary and, for a defect, the fail → pass test runs.
- **Test results screenshot** (optional): a PNG of a real test run on the branch, in the standard layout of [`templates/test-results-screenshot.html`](templates/test-results-screenshot.html) ([06-story-to-pr.md](06-story-to-pr.md) §9). No personal data in the image. Every new push gets a new run and a new screenshot.
- **Bug fix:** the Description opens with the root cause analysis (§5), then the summary of changes.

## 5. Root cause analysis (bugs)

Every bug fix comes with a root cause analysis. Give it in the chat reply that reports the fix, and carry it into the status update and the PR. Draft the issue and root cause when the failing test reproduces the defect (`spec-writer`); fill in the resolution after the fix.

```markdown
## Root Cause Analysis

**The issue:** <what the user sees, in plain words>
**Root cause:** <why it happens: the code path, missing support or wrong assumption>
**Resolution:** <what was changed to fix it, and on which side>
```

- **Length:** Root cause and Resolution are each **4 sentences or fewer**.
- Plain words a tester can follow. In chat, cite `file:line`; in the status update and PR, name the screen or feature instead.
- The root cause is the real cause, matching what the failing test proves — not the symptom restated.
- The resolution is the real fix on the correct side (`CLAUDE.md` §10, root cause first). If the real fix belongs to another team, say so and describe the contract change; never present a workaround as the resolution.

**Example**

```markdown
## Root Cause Analysis

**The issue:** After removing their profile picture, the user still sees the old one in other open sessions.
**Root cause:** The API had no way to remove a picture: the client only hid it locally, so other sessions kept loading the stored file.
**Resolution:** Server: added a remove endpoint that deletes the stored file and clears the reference. Client: calls it and refreshes the cached profile.
```
