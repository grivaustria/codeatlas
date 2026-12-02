# Legal programme: Phase 1 assessment and plan

> **Status:** Done (pending owner and legal review; report: `legal-program-report.md`) · **Date:** 2026-12-02 · **Owner:** repo owner
>
> Approved 2026-12-02 with the owner's answers to Q-03…Q-07 (D-53…D-57): non-commercial; all rights reserved by default; owner named as an individual operator, governing law Philippines [CONFIRM: legal], logs kept one month; owner-only publishing (Phase 5 stays policy + email); static legal pages.

Phase 1 of `docs/ai/legal-program.md` (skill `legal-program`): a read-only assessment of CodeAtlas against the legal, privacy and compliance programme, and the plan for Phases 2–6. Not legal advice. **[CONFIRM: legal]** marks what a qualified Philippine lawyer must decide. Evidence is cited as `path:line`; every claim was checked in the code on `development` @ `3ebe7f6`, not taken from the docs.

## 1. What CodeAtlas is, legally

- **One owner, anonymous visitors.** No self-registration (`docs/specs/srs.md:18`); the only account is the owner (`backend/src/CodeAtlas.Domain/Users/AppUser.cs:10-12`: `UserName`, `Email`, password hash). No roles or admin area beyond "signed in = owner".
- **Visitors read Public assets** (`backend/src/CodeAtlas.Domain/Assets/Asset.cs:10-15,42`; default `Private`) and can run their previews.
- **No content from anyone but the owner.** No comments, uploads, contact or feedback forms (searched `src/`: none).
- **No cookies, no analytics, no trackers** (searched `src/` and `backend/src/`: none). Browser storage holds only theme, sidebar state and the session refresh token (`src/constants/storage-keys.ts`).
- **Third party in the loop:** previews run on CodeSandbox's hosted bundler origin (`src/components/preview/bundler-config.ts:5`), so asset code (Private assets included, when the owner previews them) and visitors' IP addresses reach CodeSandbox (R-05).

Consequence: the programme in the spec assumes a multi-user platform (registration, user submissions, complaint queues, an admin panel). For CodeAtlas today, several parts shrink to "document the position and keep the door closed" rather than "build a workflow". §4 proposes that scope; §5 asks the questions that would change it.

## 2. Assessment

| Area | Current state (evidence) | Risk | Gap | Closed by |
|---|---|---|---|---|
| Server-side code execution | **Implemented.** Only the Worker registers the Docker runner (`backend/src/CodeAtlas.Worker/Program.cs:23-24`); the API never does. One `--rm` container per job: `--network none`, `--read-only`, tmpfs, user 10001, `--cap-drop ALL`, `no-new-privileges`, pids/memory/swap/cpu limits, `nofile` 256 (`backend/src/CodeAtlas.Infrastructure/Execution/DockerRunner.cs:40-55`); container env comes from the fixed `RuntimeCatalog`, not user input (`backend/src/CodeAtlas.Application/Features/Execution/RuntimeCatalog.cs:21`). Owner-only runs (`docs/architecture/security.md` §1, D-47…D-52) | Worker needs the Docker socket (root-equivalent) | Dedicated worker host at deploy (D-52) | Phase 8 deploy (roadmap) |
| Front-end preview | **Implemented.** Previews only in Sandpack's frame on a separate origin; no `srcdoc`, no `dangerouslySetInnerHTML`, no `eval` in `src/` (only a comment at `src/components/shared/markdown-view.tsx:29`); bundler origin validated (`src/components/preview/preview-panel.tsx:51`); CSP and package allow-list (D-25…D-30) | Code and visitor IPs go to CodeSandbox (R-05); real cross-origin escape test not yet written | Disclose CodeSandbox as a processor; Playwright escape test | Phase 2 (privacy notice), Phase 8 E2E |
| Stored-content XSS | **Implemented.** Code rendered as text tokens or in Monaco; Markdown sanitised (D-15, `src/test/components/shared/markdown-view.test.tsx`) | Low | — | — |
| Dependency licences | `check:licenses`: 264 npm production packages, 0 blocking, 1 to review. **`@codesandbox/nodebox` 0.1.8 is under the Sustainable Use License** (via `@codesandbox/sandpack-react` → `sandpack-client`): use "only for your own internal business purposes or for non-commercial or personal use"; distribution only "free of charge for non-commercial purposes" (`node_modules/@codesandbox/nodebox/LICENSE`) | Fine for a non-commercial personal platform; **conflicts with any commercial use** | Owner decision; exception or replacement | Q-03 → Phase 3 |
| Licensing of assets | **None.** No licence field anywhere in the domain, API or UI (searched `licen[cs]e`). Public assets are shown with no licence or copyright notice, so by default they are all rights reserved, but visitors aren't told | Visitors copy code with no terms; no attribution shown | Licence model, publish gate for Public, display | Phase 3 |
| Seed content provenance | 68 assets, provenance recorded per asset: 33 `generic` rewrites, 35 from the owner's personal projects (`seed/assets/*/asset.json` `source`); no copyright or licence headers in `seed/` (L1 search: none). R-01, R-04, D-11, D-17 already govern it | Personal-project files could contain third-party code (e.g. copied UI primitives) needing notices; work-derived patterns must stay true rewrites | Per-asset ownership confirmation before choosing a licence; no automatic licensing | Phase 3 |
| Personal data | Owner account (`AppUser`); `CreatedBy`/`UpdatedBy`, `DeviceName`, `IPAddress` on every table and in `logs.AuditLog` (`backend/src/CodeAtlas.Domain/Auditing/AuditLog.cs:6`; `backend/src/CodeAtlas.Api/Infrastructure/HttpRequestContext.cs:32`); IP used for rate limiting, in memory only (`backend/src/CodeAtlas.Api/Extensions/AuthExtensions.cs:57,60`); request logging via Serilog (`backend/src/CodeAtlas.Api/Program.cs:45`) with no IP enrichment (searched `EnrichDiagnosticContext`/`RemoteIpAddress`: none besides the above). Audit rows are written by the owner's changes, so the stored IPs are the owner's; whether a visitor's view-count increment writes an audited row is **[INFERRED: not checked]** | Small: the only data subject with stored data is the owner; visitor IPs reach CodeSandbox and the hosting provider's access logs | No retention period or purge job (searched: none); hosting log retention unknown until Q-02 | Phase 4 |
| Cookies and tracking | None | — | Cookie banner **not needed** while this holds; the privacy notice says so | Phase 2 |
| Legal pages | None; no footer exists (searched `src/`) | Public visitors see no terms, privacy notice or copyright statement | Legal section + pages | Phase 2 |
| Privacy requests | No mechanism | Visitors have almost no stored data, but the DPA rights still apply to what is processed (logs, IPs) **[CONFIRM: legal]** | A contact route (email) in the privacy notice; a form only if wanted | Phase 2 (contact), Phase 4 |
| Copyright complaints / takedown | None | Low while only the owner publishes, but a rights holder needs a way to report | A contact route and a written procedure; the owner can already set an asset Private or archive it | Phase 2 (policy), Phase 5 (decide whether a form is needed) |
| Admin capabilities | Owner is the only writer; every write endpoint `[Authorize]` (security doc §1, integration tests for 401) | — | Admin UI for legal-document versions only if content should be editable without a deploy (Q-06) | Phase 5 |
| Accessibility | Phase 8 accessibility pass planned (roadmap) | Legal pages must meet it too | Include legal pages in the pass | Phase 2, Phase 8 |

## 3. Implemented vs documented only (today)

- **Implemented:** sandboxed server execution, separate-origin preview, sanitised Markdown, no raw HTML, owner-only writes, hashed passwords and refresh tokens, rate limits, audit redaction, no tracking.
- **Documented only:** none of the legal positions are written down for visitors yet (no pages).
- **Neither:** asset licensing, retention, privacy contact, complaint route.

## 4. Proposed scope for Phases 2–6 (for approval)

| Phase | Proposal for CodeAtlas | Size |
|---|---|---|
| 2. Legal pages **(built 2026-12-02, awaiting legal review; not in effect)** | Footer with a Legal group (it also hosts the existing app links if any); one `LegalDocumentLayout` (title, effective and updated dates, version, contents, links between documents, `DRAFT: needs legal review` banner); pages: Terms of Use, Privacy Notice (owner account, logs and IPs, CodeSandbox as processor, no cookies), Code Usage Disclaimer, Copyright and Licensing Policy, Acceptable Use Policy (trimmed: no user submissions). **Static content** in the SPA to start (no DB), all from `docs/ai/templates/legal/`, placeholders for identity and contacts | M |
| 3. Asset licensing **(3a built 2026-12-02: model, gate, API, form, panel; 3b built 2026-12-02: LICENSE and npm licence field in every download, verbatim SPDX texts, licence files kept on import)** | `License` reference table (MIT, Apache-2.0, GPL-3.0-only or -or-later, Proprietary/All rights reserved; full texts verbatim); `Asset.LicenseId` (nullable), `CopyrightHolder`, `CopyrightYear`; additive migration; **server-side gate: an asset can't become Public without a licence**; existing assets stay unlicensed ("licence pending") until the owner confirms each one; licence block on the asset page, SPDX header on copy/download; owner decides on `nodebox` (Q-03) | M |
| 4. Security and privacy **(built 2026-12-02: daily one-month retention purge; host log retention left to deploy, Q-02)** | No execution changes needed (already isolated); add the retention job for `logs.AuditLog` and audit IP/device columns (period: Q-05); document what Serilog request logs contain and their retention; add the Playwright preview-escape test to the Phase 8 list; update the personal data inventory | S |
| 5. Complaints and admin **(done 2026-12-02 as policy + email: `docs/ai/legal-procedures.md`, D-56)** | **Proposal: no form or queue yet.** A copyright and abuse contact in the policy, a written review procedure, and the existing Private/archive actions as the restriction tools, with the audit log as the trail. Build the full workflow (report form, `CopyrightComplaint`, `ModerationAction`, admin review) only if CodeAtlas opens to other contributors (Q-06) | S (or L if Q-06 = yes) |
| 6. Tests and hand-over **(done 2026-12-02: `legal-program-report.md`)** | Unit: publish gate; licence display. Integration: anonymous can't change licences; Public requires a licence. UI: legal pages render, heading order, footer links, mobile widths. `legal-review` on the branch; `check:all`. Final report with the ten deliverables and the pre-launch checklist | S |

Each phase is its own branch and PR, through the normal workflow (spec → implement → review → ship).

## 5. Questions for the owner (registers Q-03…Q-07; answered 2026-12-02, see D-53…D-57)

| ID | Question | Why it matters |
|---|---|---|
| Q-03 | Will CodeAtlas ever be commercial (paid plans, ads, client work)? | `nodebox` (Sustainable Use License) is fine only for non-commercial/personal use; commercial use means replacing Sandpack's Node runtime or getting a licence **[CONFIRM: legal]** |
| Q-04 | Default licence for your own Public assets: MIT, Apache-2.0, or all rights reserved? And the licence of the CodeAtlas app itself (`legal.ownLicense`)? | Drives Phase 3 defaults and the copyright policy text; nothing is assigned without your per-asset confirmation |
| Q-05 | Business identity for the pages: your name or a business name, contact email for privacy and copyright, governing law (Philippines?), and the retention period for logs and audit IPs | Placeholders stay in the pages until answered |
| Q-06 | Will anyone other than you ever publish on CodeAtlas? | Decides whether Phase 5 builds a complaint workflow and admin UI or stays a policy and an email route |
| Q-07 | Should legal pages be editable without a deploy (DB + admin UI with version history) or are static pages enough? | Static is simpler and safer; DB editing adds a migration, admin screens and audit |

## 6. Provisions already flagged for a lawyer

Governing law and venue; enforceability of the disclaimer and liability limits under Philippine law; whether RA 11967 (Internet Transactions Act) applies (likely not for a non-commercial site with no transactions **[CONFIRM: legal]**); whether NPC registration or a DPO designation is required for this processing (one owner account, visitor IPs in logs) **[CONFIRM: legal]**; the `nodebox` licence under any commercial use; the processor relationship with CodeSandbox (its terms, data location).
