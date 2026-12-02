# Legal programme: report

> **Status:** Done (pending owner review and legal review) · **Date:** 2026-12-02 · **Owner:** repo owner · PRs: #12 (assessment + legal pages), #13 (asset licences), #14 (licence notices in downloads), #15 (retention), this PR (procedures + report)

The phased programme in `docs/ai/legal-program.md`, run on CodeAtlas (plan: `legal-program.md` in this folder; decisions D-53…D-57). **Not legal advice.** Nothing here says CodeAtlas complies with any law: it lists what was built and verified, what is only written down, and what a qualified Philippine lawyer must still decide.

## 1. Repository assessment and identified risks

Phase 1 (`legal-program.md` §2, every claim cited there with `path:line`). CodeAtlas is single-owner with anonymous readers, no sign-up, no visitor content, no cookies or analytics. Code execution was already isolated (worker-only Docker runner with no network, read-only root, dropped capabilities and limits; previews on CodeSandbox's separate origin).

| Risk | Status |
|---|---|
| R-05 Preview code and visitor IPs go to CodeSandbox | Open by design (D-25); disclosed in the Privacy Notice |
| R-06 `@codesandbox/nodebox` under the Sustainable Use License (non-commercial) | Accepted while non-commercial (D-53); recorded licence exception |
| R-07 No retention for logs and audit IP/device data | **Closed** (#15) |
| R-08 Public assets with no licence or notice | **Closed** (#13, #14) |

## 2. Implemented features

Each item: **Implemented** (with where) or **Documented only**.

| Feature | Status |
|---|---|
| Footer Legal group and © notice on every page | Implemented: `src/layouts/site-footer.tsx` |
| Five legal pages (Terms of Use, Privacy Notice, Code Usage Disclaimer, Copyright and Licensing Policy, Acceptable Use Policy) in one accessible layout with dates, version, contents and a draft notice | Implemented: `src/pages/legal/` (drafts, not in effect) |
| Licence reference data and per-asset licence + copyright notice | Implemented: `License` table, `Asset.LicenseId/CopyrightHolder/CopyrightYear` |
| Publish gate: Public needs licence, holder and year; never assigned automatically | Implemented server-side: `AssetService.ApplyLicenseAsync` (create, edit, promote, import); mirrored in the forms |
| Licence panel on asset pages | Implemented: `src/pages/assets/detail/_components/license-panel.tsx` |
| LICENSE in every ZIP and npm download; npm `license` field; verbatim SPDX texts | Implemented: `Features/Licenses/LicenseTexts.cs`, `Texts/` (checksum-guarded) |
| Licence files kept on import | Implemented: `SourceFileRules` |
| One-month retention purge | Implemented: `Infrastructure/Retention/RetentionService.cs`, daily in the API |
| Copyright, abuse, privacy-request and breach procedures | Documented only: `docs/ai/legal-procedures.md` (email-based, D-56) |
| Complaint form, review queue, admin moderation UI | Not built by decision (D-56: owner-only publishing) |
| Admin editing of legal pages with version history | Not built by decision (D-57: static pages) |

## 3. Files created and modified

By PR (counts from `git show --stat`): #12 22 files (+1142/−7); #13 53 files (+3530/−48); #14 19 files (+594/−13); #15 10 files (+253/−4); this PR: `docs/ai/legal-procedures.md`, this report, and status updates in the plan, the legal pages' reviewer comments, the docs index and `CHANGELOG.md`. Main new areas: `src/pages/legal/`, `src/layouts/site-footer.tsx`, `src/pages/assets/form/license-fields.tsx`, `src/pages/assets/detail/_components/license-panel.tsx`, `backend/src/CodeAtlas.Application/Features/Licenses/`, `backend/src/CodeAtlas.Domain/Classification/License.cs`, `backend/src/CodeAtlas.Infrastructure/Retention/`, `backend/src/CodeAtlas.Api/Infrastructure/RetentionHostedService.cs`.

## 4. Database changes and migrations

One additive migration, `20261202014555_AddLicensing`: new table `License`; nullable columns `Asset.LicenseId` (FK, restrict), `Asset.CopyrightHolder`, `Asset.CopyrightYear`. No applied migration edited. ERD v2.6 (`docs/ai/erd/CHANGELOG.md` set 8). Retention adds no schema; it updates and deletes rows.

## 5. API endpoints introduced or modified

| Endpoint | Change | Access |
|---|---|---|
| `GET /api/licenses` | New: the licence list | Anonymous (reference data) |
| `POST /api/assets`, `PUT /api/assets/{uid}` | New optional `licenseCode`, `copyrightHolder`, `copyrightYear`; 400 when Public lacks them | Owner |
| Scratch promote, `POST /api/imports` | Same three fields per asset / choice | Owner |
| `GET /api/assets…` | Responses add `license`, `copyrightHolder`, `copyrightYear` | As before |
| ZIP / npm exports | Add `LICENSE`; npm `license` | As before (visibility unchanged) |

## 6. Security controls

Implemented and tested: worker-only sandboxed execution (pre-existing, verified in Phase 1); separate-origin previews; sanitised Markdown, no raw HTML; owner-only writes; server-side publish gate; retention purge that writes no audit rows. Not yet: the real cross-origin preview-escape test and a full security review (roadmap Phase 8); an `adversary` run on this programme's changes.

## 7. Tests run and results

Last measured on `development` after #15 (CI on every PR: SQLite and Postgres backend tests, Docker image builds, worker containers, frontend build, gates, leaks: all green).

| Suite | Result |
|---|---|
| Frontend (`check:all`) | 209/209 passed; type-check, lint, format, licences pass |
| Backend (`dotnet test`) | 277 total, 0 failed, 11 skipped (Docker container-runner tests; they run in CI) |
| New tests in this programme | legal pages (25), licence panel and form gate (4), `LicensingTests` (9), `LicenseTextsTests` (9), export/import licence cases, `RetentionTests` (2) |

## 8. Outstanding gaps

1. ~~**Third-party notices for the deployed front end.**~~ **Closed 2026-12-02:** `npm run notices` (run by `prebuild` and `predev`) writes `public/third-party-notices.txt` (git-ignored) from the lockfile: every runtime npm package plus the build tools whose code ships (`tailwindcss`, `tw-animate-css`, `vite`; `legal.notices.include`), with each package's licence and notice files, and upstream texts from `scripts/notices/` for the seven packages that ship none (TP-02). 267 packages, none without a text. Linked from the footer and the Copyright and Licensing Policy.
2. **Hosting log retention** (Q-02): the host's console/access logs are outside the app; set 30 days at deploy.
3. **Existing Public assets**: any asset made Public before #13 has no licence and shows "all rights reserved" until you choose one in Edit.
4. **Stage 4 reviews** (reviewer, adversary, ui-review, legal-review) were not run on PRs #12–#15; the owner reviews later.
5. **Visual and accessibility check** of the legal pages and licence fields in a browser (no screenshots taken: Playwright not installed).
6. **Breach procedure** never exercised (tabletop before launch).

## 9. Provisions requiring review by a qualified Philippine lawyer

Every `[CONFIRM: legal]` in `src/pages/legal/_content/` and `docs/ai/legal-procedures.md`, in particular:

- Governing law, venue and dispute resolution (assumed Philippines, D-55).
- Enforceability and wording of the "as is" disclaimers and liability limits (Terms §6, Code Usage Disclaimer).
- Lawful criteria under RA 10173 for each processing purpose; the exact list and conditions of data subject rights; the response deadline for privacy requests.
- Whether NPC registration or a DPO designation is required for this processing.
- Breach-notification threshold, period and form under the NPC's rules.
- Processor and cross-border transfer terms for CodeSandbox and the future host.
- Whether RA 11967 (Internet Transactions Act) applies (assumed not: non-commercial, no transactions).
- Copyright report requirements and the takedown procedure; any employer claim to "generic" seed assets written from work patterns (R-01) before licensing them.
- The plain-language licence summaries and the reuse basis for the embedded licence texts (TP-01).
- The `nodebox` licence if CodeAtlas ever becomes commercial (R-06).

## 10. Pre-launch checklist

Ticked only when verified by a command, a test or a merged change.

- [ ] Business identity, contacts and governing law final on every page: name and email filled (D-55); governing law assumed, `[CONFIRM: legal]`
- [ ] Every legal page reviewed by a lawyer; sign-off recorded as a decision; `effectiveDate` set (removes the draft notice)
- [ ] Privacy Notice matches the inventory, processors and storage: matches PD-01/PD-02, CodeSandbox and browser storage today; the host is still unnamed (Q-02)
- [ ] Processor terms in place with CodeSandbox and the host; transfer safeguards
- [ ] NPC registration, if its thresholds apply `[CONFIRM: legal]`
- [x] Privacy contact designated (the owner's email on every page); DPO designation `[CONFIRM: legal]`
- [x] Breach response plan written (`docs/ai/legal-procedures.md` §4); [ ] exercised
- [ ] Privacy request handled end to end once (procedure written, §3)
- [x] No consent banner needed: no cookies, analytics or trackers (searched; `L5`/`L6` rules watch new code)
- [x] Retention job built and tested (#15); [ ] confirmed running in production
- [x] Public requires a licence or All rights reserved, server-enforced (#13); [ ] existing Public assets given a licence by the owner
- [x] Copyright procedure written (§1); [ ] exercised once
- [x] Code execution sandboxed (worker containers, CI-tested); [ ] `adversary` and the Phase 8 escape test
- [x] `check:licenses` clean; downloads carry LICENSE (#14); third-party notices built and served with the front end (`/third-party-notices.txt`)
- [ ] WCAG 2.2 AA review of legal pages, licence fields and the editor
- [x] `check:all` no regressions; owner-only endpoints refuse anonymous callers (existing 401 tests)
