---
name: legal-program
description: Build a product's legal, privacy and compliance features in phases — repository assessment, legal pages (terms, privacy policy, code-usage disclaimer, copyright and licensing policy, acceptable use) with a footer Legal section, per-resource content licensing with a publish gate, privacy-request handling, a copyright complaint and takedown workflow with admin review and audit trail, and sandboxing of user-submitted code. Use when asked to add legal pages, a privacy policy or terms, a licensing system, a takedown or DMCA process, or a "legal and compliance framework". Uses placeholders for business details and flags every provision needing a lawyer.
---

# Legal programme

The build plan is `docs/ai/legal-program.md`; the rules are `docs/ai/legal-compliance.md`; the page drafts are `docs/ai/templates/legal/`. This skill runs the plan through the normal workflow (`CLAUDE.md` §10): each phase is a story with a spec, tests, review and its own PR.

## Non-negotiables

- **Not legal advice.** Never invent a statutory provision, a section number, a deadline or a regulator's requirement. Name laws at the statute level unless you have the official text in front of you. Anything a lawyer must settle is marked **[CONFIRM: legal]** in the page and in the report.
- **No false claims.** A page never says the product complies with a law, and never describes a control that doesn't exist. Every control statement is marked `implemented (path:line)` or `documented only`.
- **No misleading waivers.** Liability limits apply "to the extent permitted by applicable law" and never exclude what the law doesn't allow to be excluded.
- **Placeholders, not guesses,** for the legal entity, addresses, contacts, DPO, governing law, dates, ages, periods and caps.
- **Reuse the project:** its layout, design tokens, shared components, auth policies, base entity, audit mechanism, migrations and test patterns. No new dependency without the owner's approval (`legal-review` checks its licence).
- **Security first:** never execute user code in the API process; never auto-remove content on an unverified report; admin features are refused by the server to ordinary users, not just hidden.

## Steps

1. **Phase 1, assessment (read only).** Fill the assessment table from `legal-program.md` Phase 1 with `path:line` evidence. Fill §0 of `legal-compliance.md` as far as the code shows; the rest becomes questions. Write the plan into `docs/ai/plans/`, list the open questions as `Q-xx` in the registers, and **stop for the owner's approval** of the plan and the phase order.
2. **Phase 2, legal pages.** Copy the drafts, replace what is known, keep placeholders for the rest. One document layout; footer Legal group; dates and version; `DRAFT: needs legal review` banner; semantic, accessible, responsive. Run `ui-review`.
3. **Phase 3, licensing.** Reference table plus per-resource licence fields (additive migration), server-side publish gate, display on resource pages, full licence texts verbatim from the steward. Existing content gets *licence pending*; never assign a licence automatically.
4. **Phase 4, security and privacy.** Find every execution path for user code. If it runs in the server process, stop and report it as HIGH; implement the front-end sandbox or a separate execution service per §4.1, or disable execution and write the proposal. Walk the privacy review in §4.2 and update the personal data inventory. Add the privacy-request flow.
5. **Phase 5, complaints and admin.** Report form, complaint and moderation-action model, state machine, admin review behind a server-side policy, owner notification, append-only audit trail.
6. **Phase 6, tests and hand-over.** The tests listed in Phase 6, `adversary` on the sandbox and forms, `legal-review` on the whole branch, `check:all`.

## Report

Close every phase, and the programme, with the ten deliverables from `legal-program.md` ("Deliverables"), using `claim-verification` for every count and result. The pre-launch checklist is ticked only for items verified by a command or a test; the rest stay open and are listed.
