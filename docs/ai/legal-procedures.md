# Legal procedures (owner's runbook)

> Owner: repo owner. Measured on `development` @ eb9baae, 2026-12-02. Update when: a procedure changes, a deadline is confirmed by counsel, or a step is automated.

How the owner handles what the legal pages promise (legal programme Phase 5, D-56: owner-only publishing, so requests arrive by email and are handled by hand). **Not legal advice.** Deadlines marked **[CONFIRM: legal]** are placeholders until a qualified Philippine lawyer confirms them.

**Where records live.** Reports and requests contain the sender's personal data, so they stay in the contact mailbox (one folder per kind: `copyright`, `abuse`, `privacy`, `breach`), never in this repo, a ticket or a commit. Asset changes made while handling a case are recorded in the audit log (kept one month, D-55); note the asset slug and the outcome in the mailbox thread so the decision outlives the log.

## 1. Copyright reports (Copyright and Licensing Policy §6–7)

1. **Acknowledge** the email, aiming for within 2 business days, quoting the asset URL. **[CONFIRM: legal]** any required response time.
2. **Check it's complete:** the asset, the work claimed, why it infringes, the reporter's details and relationship, the good-faith and accuracy statements. If something is missing, ask for it; don't act yet.
3. **Assess.** Compare the asset with the claimed work. Check the asset's provenance (`seed/assets/<slug>/asset.json` `source`; registers R-01, R-04, TP-xx). Never decide on the report alone.
4. **Restrict while reviewing** only if the report looks substantiated: edit the asset and set it **Private** (visitors lose access; nothing is deleted).
5. **Decide:** keep (report not substantiated), change (rewrite or add attribution and the original licence), keep Private, or archive. Write the reason in the thread.
6. **Tell** the reporter the outcome. If the asset was submitted by someone else (not possible today, D-56), they would get a counter-notice chance first.
7. **Repeat reports** about the same source: review the other assets with the same provenance.

## 2. Abuse and vulnerability reports (Acceptable Use Policy)

1. Acknowledge; never ask for or accept exploit code by email beyond what's needed to reproduce.
2. Reproduce locally, not against production. Fix through the normal workflow (`CLAUDE.md` §10, a defect with a failing test first).
3. Thank the reporter and agree a disclosure date after the fix ships.
4. If personal data may have been exposed, follow §4 at once.

## 3. Privacy requests (Privacy Notice "Your rights")

What exists to give back (PD-01, PD-02):

| Data | Where | Who it's about |
|---|---|---|
| Owner account (user name, email, password hash, last sign-in, hashed tokens) | `app.AppUsers`, `app.RefreshTokens` | the owner only |
| IP address and device name on audited rows and `logs.AuditLog` | every table, `logs` schema; cleared or deleted after 30 days | the owner (only the owner changes data) |
| Request data in the host's logs and CodeSandbox's logs | outside CodeAtlas | visitors |

1. **Verify identity** before acting (reply from the address the request came from; ask for details that match the data, never for ID documents unless counsel says so).
2. **Visitors:** CodeAtlas stores no visitor rows. Tell them so, point to the host's and CodeSandbox's privacy notices for their logs, and note that anything in CodeAtlas's own logs is gone within a month.
3. **Respond** within the period the law requires. **[CONFIRM: legal]** the deadline under RA 10173 and NPC rules; until confirmed, aim for 15 days.
4. **Record** the request and the answer in the `privacy` mailbox folder.

## 4. Personal data breach response

1. **Contain** (minutes to hours): revoke sessions (rotate `Jwt__SigningKey` to invalidate every token), rotate the database credentials and any leaked secret, take the affected component offline if needed.
2. **Assess** (same day): what data, whose, how many people, how it happened, whether it is likely to cause real risk of serious harm.
3. **Notify** if it meets the threshold: the National Privacy Commission and the affected people, within the period the Data Privacy Act and the NPC's breach-management rules set (currently 72 hours from knowledge, subject to those rules). **[CONFIRM: legal]** the threshold, the form and the content.
4. **Fix** the cause through the workflow (failing test first), and add a lesson to `self-improve.md`.
5. **Record** a timeline in the `breach` mailbox folder: when it was found, what was done, who was notified and when.

Status: **documented only**. Never exercised; run a tabletop of steps 1–3 before launch.

## 5. Changing a legal page

1. Edit the document in `src/pages/legal/_content/`; keep every `status:` comment true (implemented with a path, or documented only).
2. Bump `version` and `lastUpdated`; set `effectiveDate` only after the owner records counsel's sign-off as a decision in `docs/ai/registers.md`. That removes the draft notice.
3. Material changes to the Terms or the Privacy Notice: tell users before they take effect (the pages promise it).
4. Run `legal-review` on the change; add a `CHANGELOG.md` line.
