# Legal page drafts

Starting drafts for a product's legal pages (`docs/ai/legal-program.md` Phase 2). **They are not legal advice and not finished documents.** A qualified lawyer in each jurisdiction the product serves must review them before launch.

| File | Page |
|---|---|
| [terms-of-service.md](terms-of-service.md) | Terms of Service |
| [privacy-policy.md](privacy-policy.md) | Privacy Policy (structured around the Philippine Data Privacy Act of 2012; add other regimes the product is subject to) |
| [code-usage-disclaimer.md](code-usage-disclaimer.md) | Code / content usage disclaimer |
| [copyright-licensing-policy.md](copyright-licensing-policy.md) | Copyright and licensing policy, with infringement reporting |
| [acceptable-use-policy.md](acceptable-use-policy.md) | Acceptable use policy |

How to use them:

1. Copy a draft into the product's content, then replace every `<placeholder>`. Never invent a value: an unknown name, address, date or governing law stays a placeholder and goes in the deliverables' gap list.
2. Delete sections that don't apply, and say so in the review notes. Don't keep a promise the product doesn't keep.
3. Every statement about a control carries a status for the reviewer: `<!-- status: implemented (path:line) -->` or `<!-- status: documented only -->`. A "documented only" statement is either built before launch or reworded so it doesn't claim the control exists.
4. **[CONFIRM: legal]** marks a provision a lawyer must decide. Keep the marker until the review, and list every one in the final report.
5. Keep the `DRAFT: needs legal review` banner until the owner records counsel's sign-off as a decision in `docs/ai/registers.md`.
6. Show the effective date, last-updated date and version on every page; keep earlier published versions.

Law references in these drafts are named only at the level of the statute or the regulator, never with invented section numbers. If a section number is added, it is checked against the official text first.
