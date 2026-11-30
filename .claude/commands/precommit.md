---
description: End of Stage 3 — format, CI checks, compliance check, structural audit, then the suggested commit message
---

1. Frontend, always first and in this order: run `npm run format`, then `npm run ci:check` (type-check, lint, format check). Fix every failure and re-run `npm run ci:check` until it passes. (Other projects: run the commands in `precommit` of `scripts/harness.config.json`, if any.)
2. Run `npm run check:compliance` (or `node scripts/compliance-diff.mjs`). Fix every violation; raise REVIEW items with me.
3. Run the `compliance-audit` skill in diff mode on the files listed under "Needs structural audit" (skip if none).
4. Run the tests for the area you changed and show the result.
5. Only when 1–4 are clean: suggest the commit message in the format of `docs/ai/04-delivery-handover.md` §2, as one fenced block. Do not commit unless I ask. When committing, stage what `npm run format` changed: the `precommit-gates` hook runs `format` and `ci:check` again and blocks the commit if either fails or changes a staged file.
