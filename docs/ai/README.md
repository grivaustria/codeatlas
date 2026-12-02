# Reference set (AI harness)

> Measured on `<branch>` @ <short-sha>, <YYYY-MM-DD>. Owner: <role>. Update when: a document is added, renamed or removed.

Reference documents for **<project>**. `CLAUDE.md` holds the rules; these hold the detail. In a multi-repo system, keep the **shared, whole-system** documents (architecture across repos, key flows, risk and decision registers, requirement traceability) in one repo only and link to them from the others.

| # | Document | Holds |
|---|---|---|
| 01 | [Architecture](01-architecture.md) | Stack, folder map, routing, API client, auth, env vars, dev server |
| 02 | [Route / feature catalog](02-route-catalog.md) | Every route or screen with status: real, placeholder, mock, client-only |
| 03 | [Test coverage](03-test-coverage.md) | What tests cover, what they don't, first tests to write |
| 04 | [Delivery hand-over](04-delivery-handover.md) | Commit format, module codes, status update, PR description, RCA |
| 05 | [Recipes](05-recipes.md) | How to build the recurring shapes (list screen, CRUD modal, picker, URL state, endpoint) |
| 06 | [Story to PR](06-story-to-pr.md) | Every step from work item to open PR, with the trap at each step |
| 06 | [E2E tests](06-e2e.md) | Running E2E, credentials via env, screenshot evidence |
| — | [Design guideline](design-guideline.md) | The visual standard: palette, type, components, tables, modals, accessibility |
| — | [Registers](registers.md) | Risks `R-`, decisions `D-`, personal data inventory `PD-`, third-party code `TP-`, open questions `Q-` |
| — | [Legal compliance](legal-compliance.md) | Legal profile; copyright and code provenance; dependency licences; assets and brands; personal data and privacy laws; other regimes; what the AI never claims |
| — | [Legal procedures](legal-procedures.md) | Owner's runbook: copyright and abuse reports, privacy requests, breach response, changing a legal page |
| — | [Legal programme](legal-program.md) | Phased build of legal pages, content licensing, privacy requests, takedown workflow, code sandbox; deliverables; pre-launch checklist |
| — | [Legal page drafts](templates/legal/README.md) | Terms, privacy policy, code-usage disclaimer, copyright and licensing policy, acceptable use (drafts for legal review) |
| — | [Lessons](12-lessons.md) | Generic lessons worth knowing before the first task |
| — | [ERDs / schema](erd/README.md) | Data model per module (design intent; code wins) + versioned changelog with a freshness rule |
| — | [Plans](plans/README.md) | Approved plans, one per feature, with a status header |
| — | [Proposals](proposals/README.md) | Design changes awaiting a decision |
| — | [Templates](templates/) | Fill-in templates (new module, new screen, test-results evidence) |

## Conventions

- Every document starts with: `> Measured on <branch> @ <short-sha>, <YYYY-MM-DD>. Owner: <role>. Update when: <what makes it stale>.`
- Cite `path:line` for every claim.
- `[INFERRED]` = read from code, not stated anywhere. `[CONFIRM]` = only the owner or domain expert can answer.
- Say how every count was measured (the command). Counts the docs quote can be checked automatically: mark them `<!-- claim: <command> = <value> -->` and run `node scripts/doc-claims.mjs`.
- Never print secrets, never name real people (use roles), never copy confidential client text verbatim.
- If you change something described here, update the document in the same pull request.
