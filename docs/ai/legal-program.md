# Legal programme playbook: building a product's legal, privacy and compliance features

> Measured on `<branch>` @ <short-sha>, <YYYY-MM-DD>. Owner: <owner>. Update when: a phase is delivered, a gap is closed, or counsel reviews a document.

How to give a product its legal features: legal pages, licensing of published content, privacy-request handling, a copyright complaint and takedown workflow, admin moderation with an audit trail, and, when the product runs user-submitted code, a sandbox. The `legal-program` skill runs it phase by phase. The rules are in `legal-compliance.md`; this file is the build plan.

**Ground rules (from `legal-compliance.md` §6):** this is software work, not legal advice. Never invent a statutory provision or a section number you can't cite. Never write that the product "complies" with a law because a page exists. Never write a liability waiver that claims more than the law allows. Use `<placeholders>` for business identity, addresses, contacts, governing law and dates. Mark every provision a qualified lawyer must review with **[CONFIRM: legal]**. In every document and report, separate **Implemented** (a control exists in code, with `path:line`) from **Documented only** (a policy with no control behind it yet).

## Phase 1: Repository assessment (read only)

Inspect before building anything; reuse what exists.

| Look at | Record |
|---|---|
| Architecture, routing, layout (header and footer), design tokens, shared components | Where pages, nav links and document layouts go; the components to reuse |
| Authentication, roles and policies; is there an admin area? | How "admin only" is enforced server-side today |
| Database schema and migrations; the audit mechanism | Base entity and audit columns (the foundation's `AuditableEntity`) and how new tables are added |
| Every place personal data is collected, stored, shown, logged or sent (§3) | Rows for the *Personal data inventory* in `docs/ai/registers.md` |
| Cookies, browser storage, analytics, error monitoring, third-party scripts and fonts | Consent needs (`legal-compliance.md` §4.2 rule 9) |
| The published-content model (resources, posts, snippets, uploads) | Where a licence designation and moderation status fit |
| Any execution of user-supplied code, expressions or templates | Where it runs, with what privileges (§4) |
| Dependencies | `npm run check:licenses` output |

**Output:** an assessment table (feature → current state → risk → gap → phase that closes it). Save it as a plan in `docs/ai/plans/` and get the owner's approval before Phase 2.

## Phase 2: Legal pages

Start from the drafts in `docs/ai/templates/legal/`:

| Page | Template | Must cover |
|---|---|---|
| Terms of Service | `terms-of-service.md` | Purpose and scope, user responsibilities, accounts and termination, IP ownership, content licensing, user content, third-party services, limitation of liability *to the extent permitted by law*, availability and changes, disputes and governing law, amendments |
| Privacy Policy | `privacy-policy.md` | Data collected, purposes and legal basis, cookies and analytics, processors, retention, data subject rights and how to exercise them, security measures, breach handling, privacy contact (DPO) |
| Code / content usage disclaimer | `code-usage-disclaimer.md` | Provided for development and education; review and test before use; no guarantee of production readiness; the user secures their implementation; third-party licences still apply; limits apply only as far as the law allows |
| Copyright and licensing policy | `copyright-licensing-policy.md` | Ownership, per-resource licences, attribution, redistribution and modification, infringement reports, review and removal procedure |
| Acceptable use policy | `acceptable-use-policy.md` | No malicious code, unauthorised access, malware, editor or sandbox abuse, unauthorised scraping or redistribution, attacks on infrastructure, uploading confidential or infringing material |

Build rules:
- **One reusable document layout:** title, effective date, last-updated date, version, a table of contents, and links between the legal documents. Semantic HTML (`<main>`, `<article>`, `<nav aria-label>`, real headings in order, `<time datetime>`), readable line length, responsive, the project's typography and tokens, no decorative icons. It must look like part of the product.
- **Footer:** a "Legal" group linking every page; also link the privacy notice from every form that collects personal data, and the terms from sign-up.
- **Content source:** static content is fine to start. If the owner wants admin editing (Phase 5), store documents with versions: `version`, `effectiveDate`, `publishedAt`, `status` (draft / published / archived), body; published versions are immutable; a new edit is a new version. Show users the published version only.
- **Drafts stay drafts:** every page shows a `DRAFT: needs legal review` banner until the owner records counsel's sign-off as a decision in the registers. The AI never removes the banner.
- **Acceptance of terms:** if sign-up accepts the terms, store which version and when (`TermsVersionAccepted`, `TermsAcceptedAt`). No pre-ticked boxes.

## Phase 3: Licensing of published content

Applies when the product publishes code, components, snippets, templates, designs or other works.

- **Model:** a `License` reference table (code, name, SPDX id or `LicenseRef-Proprietary`, short description, attribution requirements, permissions, conditions, limitations, full-text URL or stored text, `IsActive`, display order) plus, on each publishable resource, `LicenseId`, `CopyrightHolder`, `CopyrightYear` and an optional `AttributionNotice`. Follow the project's DB conventions (surrogate key, audit columns). New licences are rows, not code changes.
- **Initial set:** MIT, Apache-2.0, GPL-3.0-only (or `-or-later`; pick one deliberately), and Proprietary / All Rights Reserved. Store the official licence texts verbatim from the licence steward (opensource.org, apache.org, gnu.org); never paraphrase a licence text.
- **Publishing gate (server-side):** a resource can't move to *published* without an explicit licence, or an explicit *restricted access* designation. Enforce it in the domain or application layer and in the database (not null on publish, or a check constraint); the form validates too, but the server is the authority.
- **Existing content:** never assign a licence automatically. Existing resources get `LicenseId = null` and status *licence pending*; a person confirms ownership and authority to license each one. Report the count.
- **Display:** the resource page shows the licence name, a plain-language summary, the copyright notice (`© <year> <holder>`), attribution requirements, and a link to the full text. Copy and download actions include the notice and SPDX header in the copied code where the licence requires it.
- **Compatibility warnings:** if a resource declares dependencies, show their licences and warn when a GPL resource is combined with incompatible ones. **[CONFIRM: legal]** for the wording.

## Phase 4: Security and privacy

### 4.1 Untrusted code execution

If users can run code (an interactive editor, playground, plug-ins, formulas, templates):

- **Never** execute it inside the application server's process, its container, or with its identity, environment variables, file system or network. No `eval`, `new Function`, `Process.Start`, `CSharpScript`, `Assembly.Load` of user code in the API (flagged by `L9`).
- **Front-end-only execution** (JavaScript, TypeScript, JSX previews): run in an `<iframe sandbox="allow-scripts">` **without** `allow-same-origin`, served from a separate origin (a dedicated preview domain), with a strict Content Security Policy (`default-src 'none'`; scripts only from the preview bundle; `connect-src 'none'` unless needed), communicating only by `postMessage` with origin checks and a message schema. A Web Worker with a timeout (`worker.terminate()`) for pure computation. Never `dangerouslySetInnerHTML` or `innerHTML` with user content in the main app.
- **Server-side execution** (other languages, builds): a separate execution service, never the API. Each run in a fresh, disposable, unprivileged sandbox (gVisor, Firecracker microVM, or a hardened container: non-root, read-only root fs, `--network none`, seccomp/AppArmor, dropped capabilities, no host mounts), with wall-clock and CPU timeouts, memory, process (pids) and output-size limits, no secrets in its environment, and no access to other users' data. The API queues a job and returns the result; it never shells out.
- **Around it:** authentication for running code, per-user and per-IP rate limits, request size limits, input validation, abuse logging without storing code containing personal data longer than needed, and a kill switch.
- **If isolation can't be built with the current architecture,** don't ship execution. Ship view-only or front-end-sandboxed preview, document the limitation as a risk `R-xx` and write the target architecture as a proposal in `docs/ai/proposals/`. An unsafe workaround is never acceptable.
- **Test it:** the `adversary` skill attacks the sandbox (infinite loop, memory bomb, `fetch` to an internal address, reading `process.env`, cookie or `localStorage` access from the frame, `window.parent` access, XSS in shared snippets).

### 4.2 Privacy review

For every feature in the Phase 1 inventory (registration, sign-in, profile, contact and feedback forms, analytics, cookies and session storage, user content, logs):

- Remove fields that aren't needed; make optional fields optional.
- Credentials: hashed with the framework's slow hasher; tokens short-lived and rotated; no credential in logs, URLs or browser storage beyond what the auth design requires.
- Access control: owners and admins only, checked server-side per record.
- Retention: a period per store, enforced by a job or documented as a gap.
- **Privacy requests:** a form or authenticated page for access, correction, deletion, portability and objection; requests stored with type, status, timestamps and handler; identity verified before acting; the owner sets the response deadline the applicable law requires **[CONFIRM: legal]**; actions are audit-logged.
- Logs and errors: no personal data, request bodies or stack traces to clients (rule `L8`, `D17`).
- Consent: non-essential cookies and analytics off until consent (`L5`, `L6`).

## Phase 5: Copyright complaints, takedown and admin

- **Report form** (public, rate-limited, with bot protection that doesn't track people): the resource reference (URL or id), the work claimed to be infringed, a description, the reporter's name, email and relationship to the rights holder, a good-faith statement and an accuracy statement, and a signature (typed name). Collect nothing more. Link it from every resource page and the copyright policy.
- **Model:** `CopyrightComplaint` (surrogate key, reference number, resource id, claimed work, description, reporter fields, statements, `Status`, `ReceivedAt`, `ResolvedAt`, resolution note, audit columns) and `ModerationAction` (complaint id, resource id, action, from-status, to-status, reason, actor, timestamp). Statuses: `Received → UnderReview → (Rejected | ActionTaken | NeedsInfo) → Closed`; resource moderation: `Visible | Restricted | Removed | Reinstated`.
- **Rules:** nothing is removed automatically on an unverified report. An admin reviews, may restrict while reviewing, records a reason for every change, notifies the resource owner (with a counter-notice path), and every action writes a `ModerationAction` row that is never edited or deleted. Reporter data is personal data: inventory row, retention period, visible to admins only.
- **Admin area** (only if the product has one, or the owner approves adding it): legal document versions and publication dates, complaints, resource licences, moderation status, privacy requests. Server-side role policy on every endpoint (`[Authorize(Policy = "Admin")]` or the project's equivalent); admin routes hidden from ordinary users **and** refused by the API; integration tests prove an ordinary user gets 403.
- **Audit trail:** every admin change (document publish, licence change, moderation action, privacy-request decision) is recorded with actor, time, before and after. Use the project's audit mechanism; don't build a second one.

## Phase 6: Tests and hand-over

- **Unit:** publishing without a licence is refused; licence display data; complaint status transitions (no skipping, no auto-removal); privacy-request transitions.
- **Integration:** anonymous and ordinary users get 401/403 on every admin endpoint; the report endpoint validates input and rate-limits; a published legal document can't be edited in place.
- **Front end:** legal pages render with headings in order and pass the accessibility checks (`ui-review`); footer links; mobile and desktop layouts (E2E screenshots, `docs/ai/06-e2e.md`).
- **Security:** `adversary` on the sandbox and the report form; `npm run check:licenses`; `check:all` with no regressions.

## Deliverables (the final report)

1. Repository assessment and identified risks (Phase 1 table).
2. Features implemented, each marked **Implemented** (`path:line`) or **Documented only**.
3. Files created and modified.
4. Database changes and migrations (names; additive only).
5. API endpoints added or changed, with their auth policy.
6. Security controls implemented, and the ones still missing.
7. Tests run, with the commands and their results (`claim-verification`).
8. Open gaps, each as a risk `R-xx` in the registers.
9. Provisions needing review by a qualified lawyer in the relevant jurisdiction (every **[CONFIRM: legal]**).
10. The pre-launch checklist below, with each item ticked only when verified.

## Pre-launch checklist

- [ ] Business identity, addresses, contacts, DPO and governing law filled in on every legal page (no `<placeholders>` left)
- [ ] Every legal page reviewed by a qualified lawyer; sign-off recorded as a decision; draft banners removed by the owner
- [ ] Privacy policy matches the personal data inventory, the processors list and the cookies actually set
- [ ] Data processing agreements signed with every processor; transfer safeguards in place
- [ ] Registration with the privacy regulator done, if its thresholds apply **[CONFIRM: legal]**
- [ ] DPO or privacy contact designated, and the mailbox monitored
- [ ] Breach response plan written; who notifies the regulator and users within the legal deadline
- [ ] Privacy request flow tested end to end, with the response deadline set
- [ ] Consent banner blocks non-essential cookies and analytics until consent; tested in a clean browser
- [ ] Retention jobs running, or each gap recorded as a risk
- [ ] Every published resource has a licence or a restricted designation; licence-pending items hidden or flagged
- [ ] Copyright complaint form, admin review, owner notification and counter-notice path tested
- [ ] Code execution sandboxed (or disabled) and attacked by `adversary`; no secrets reachable
- [ ] `check:licenses` clean; `THIRD-PARTY-NOTICES` shipped with distributed builds
- [ ] Accessibility: WCAG 2.2 AA review of the legal pages, forms and editor
- [ ] `check:all` shows no regressions; admin endpoints proven to refuse ordinary users
