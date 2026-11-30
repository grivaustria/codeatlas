---
description: Stage 1 Ground — read the rules, lessons, plans and docs for a work item before planning
argument-hint: <work item id, optional>
---

Run Stage 1 (Ground) of `CLAUDE.md` §10 for work item `$ARGUMENTS`.

1. Read `CLAUDE.md`, the last 10 entries of `self-improve.md`, and the open questions in `docs/ai/registers.md`.
2. If a work item id was given, read it with the tracker skill (`get`). If not, ask for it (optional, but always ask), and ask whether there is a design doc or ERD.
3. Check `docs/ai/plans/` for overlapping work; if one overlaps, name it and ask whether to use, update or leave it.
4. Check design-doc freshness (`docs/ai/erd/CHANGELOG.md`). If a provided design differs from the saved one, list the mismatches in a table and stop for a decision.
5. Read the `docs/ai/` files the task touches (`CLAUDE.md` §9) and the code they point to.
6. Propose the branch name and the worktree command; do not create it until the developer agrees.

End with: the files, flows and risks (risk register IDs) the change touches, and any open questions.
