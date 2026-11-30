---
description: Stage 4 Review — independent review, red-team, and UI review for the current branch
argument-hint: <base branch, optional>
---

Review the current branch against `$ARGUMENTS` (default: the base branch in `scripts/harness.config.json`).

1. Launch the `reviewer` subagent (fresh context, `pr-reviewer-checklist`).
2. Launch the `adversary` subagent on the same change.
3. If any UI file changed, run `ui-review` in `full` mode on the changed screens.

Combine the results into one findings table, most severe first, and one verdict: Block (any HIGH) | Needs changes | Approve. The AI never approves its own work; this is input for the developer's decision.
