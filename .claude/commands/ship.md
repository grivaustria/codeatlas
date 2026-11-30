---
description: Stage 5 Ship — run all gates and produce the status update and PR description
---

1. Frontend: run `npm run format`, then `npm run ci:check`, in that order; fix every failure. Then run `npm run check:all` and show the summary block. If it reports regressions, stop and triage them with `triaging-test-failures`.
2. Add this change's line under `## [Unreleased]` in `CHANGELOG.md` (Added / Changed / Fixed / Removed, written for the people who use the project). Cutting a version is `/release`.
3. Give the status update (`docs/ai/04-delivery-handover.md` §3) as one fenced markdown block, filled from this branch's commits and a test run made for it.
4. If I have permitted the push: check for merge conflicts with the target branch (`docs/ai/06-story-to-pr.md` §11) and report any before going on. Then give the PR description (§4), with the `check:all` summary appended and, for a defect, the fail → pass runs and the root cause analysis first.
5. Offer the tracker writes (link PR, move state) as dry runs. Apply each only after an explicit yes.
6. Ask whether anything surprised us; if so, propose one line for `self-improve.md`.
