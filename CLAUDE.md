# CLAUDE.md — CodeAtlas

Read this first on every task. It holds the rules; `docs/ai/` holds the detail. If something here is wrong or stale, fix it in the same pull request and add a line to `self-improve.md`.

## 1. Project overview

CodeAtlas ("Your engineering knowledge, organized and reusable") is a personal engineering platform: a library of reusable components, helpers, hooks, snippets and docs (Library), a Monaco-based editor (IDE) and a live-preview playground, all on one asset model. One owner edits; anyone may read assets marked Public. It holds no personal data beyond the owner account.

- **Accepted against:** `docs/specs/srs.md`. Requirement IDs look like `FR-LIB-01`, `NFR-SEC-01`.
- **Work items:** GitHub Issues (`tracker.kind`); references look like `#123`. Phases and checklists live in `docs/ai/plans/`.
- **Current scope:** Phase 8 — Production readiness is built (`docs/ai/plans/phase-8-report.md`): security review fixes, Playwright E2E and accessibility suites, the NFR-PERF run, and a deploy to Vercel (web app and API container) + Neon: release branch to Vercel, tag to migrations and checks (D-59; README "Deploying"). The first deploy waits on the owner's provider setup. Server runs are off in production (D-58); stored code runs only in the worker's containers (D-06, D-48).
- **Owner:** the repo owner (solo developer); domain expert: the owner. On any business-rule ambiguity, stop and ask; never invent a rule.
- **Branches:** work branch `feature/<topic>` from `development`, in a git worktree. Never commit directly to `main` or `development` (enforced: `guard-bash` hook). Version branches `release/vX.Y.Z` are frozen release snapshots: never commit to them (skill `release-versioning`).
- **Commits and pushes:** only when the developer asks. AI attribution trailers in commits/PRs: not allowed.
- **Before every commit (frontend), always, in this order:** `npm run format`, then `npm run ci:check` (type-check, lint, format check). Fix every failure, re-stage what `format` changed, and only then commit. Enforced: the `precommit-gates` hook runs `precommit` from `scripts/harness.config.json` before every `git commit` and blocks it on a failure; CI runs the same `ci:check` (`.github/workflows/frontend.yml`, job `build`).
- **Legal profile:** public web app (SaaS); anyone may read Public assets; one owner account. Non-commercial (D-53). Privacy law: Philippine Data Privacy Act of 2012 (RA 10173); others depend on where readers are `[CONFIRM: legal]`. Own licence: all rights reserved (D-54). Per-asset licences: chosen by the owner per asset, required (with a copyright notice) before an asset is Public (D-54; `AssetService.ApplyLicenseAsync`). Logs kept one month (D-55). Full profile: `docs/ai/legal-compliance.md` §0 (`legal.*` in `scripts/harness.config.json`).
- **Third-party skills** (UI: `frontend-design`, `impeccable`, `make-interfaces-feel-better`, `ui-ux-pro-max`, and the web-quality set `accessibility`, `best-practices`, `core-web-vitals`, `performance`, `seo`, `web-quality-audit`; .NET: `dotnet-webapi`, `optimizing-ef-core-queries`, `analyzing-dotnet-performance`, `microbenchmarking`) are advisory: this file, `docs/ai/design-guideline.md` and `docs/ai/CLAUDE.dotnet.md` win every conflict. Each has a "Project scope" section; none may install packages or tools, or send project content to an outside service, without the owner's approval.

## 2. Tech stack

| Layer | What | Version | Note |
|---|---|---|---|
| UI | React + Vite + Tailwind + shadcn/ui | 19.2 / 7 / 4.1 | foundation: `docs/ai/foundation-frontend.md` |
| Data | TanStack Query + Router, React Hook Form + Zod | 5 / 1 / 7 / 4 | Zustand only for the access token |
| Server | ASP.NET Core (4-layer modular monolith) | .NET 10 | foundation: `docs/ai/foundation-aspnet.md` |
| Database | PostgreSQL + EF Core (SQLite in tests) | 17 / 10 | schemas `app`, `logs` |
| Tests | Vitest + Testing Library; xUnit v3 | 5.1 / 3 | `src/test/`, `backend/tests/` |
| Runtime | Node / .NET | 22 / 10 | pinned in `.nvmrc` / `backend/global.json` |

## 3. Coding standards

When in doubt, match the surrounding file; never reformat a file you are not otherwise changing.

- **Format:** Prettier (`.prettierrc`, Tailwind class sorting) for `src/`; .NET conventions for C#. Run `npm run format` on files you change (the `format-on-edit` hook does this after every edit).
- **Lint:** ESLint errors: `type` not `interface`, no `switch`, no `continue`, no `any`, React hooks rules. C#: analyzers at latest-recommended, warnings are errors. Do not add new warnings (enforced on added lines: `check:compliance`).
- **Control flow:** early returns; no switch; no continue (TS, enforced by ESLint).
- **Files:** kebab-case in `src/` (PascalCase only for C#), at most 500 lines (`compliance.maxLines`); frontend features follow `src/api/<module>/` + `src/pages/<area>/<screen>/`, backend features `Features/<Feature>/`.
- **Components / modules:** function components with named exports; one component per file except small private parts.
- **Errors:** the backend throws `ApiException` (envelope); the frontend renders `ErrorState` / `describeError`, never raw messages.
- **Forms:** React Hook Form + a Zod schema next to the page that mirrors the backend DataAnnotations; `FormField` for every input.
- **Types:** `type` aliases only (except module augmentation); DTO types live in `<module>.types.ts`.
- **Comments:** minimal. Code waiting on another team gets `// TODO(<team>): <what is needed; what to remove once it lands>`. No plain TODO/FIXME (enforced: rule D14).
- **UI:** follow `docs/ai/design-guideline.md`. lucide-react icons, theme tokens from `src/index.css` (no raw hex, no `dark:`), WCAG 2.1 AA (labels, focus rings, roles).

## 4. Architecture patterns

- **Routing:** code-based TanStack Router routes in `src/routes/router.tsx` (the one place to add one); sidebar entries in `src/layouts/nav-items.ts`.
- **API calls:** only through `apiRequest` / `apiPaged` (`src/api/client.ts`). Never raw fetch (enforced: rule A9).
- **Module pattern:** `src/api/<module>/` with `.api`, `.keys`, `.queries`, `.mutations`, `.types`, `index.ts`. Mutations invalidate their module's `keys.all`.
- **Lists:** paged on the server. Never load whole tables in new code.
- **Template for a new feature:** `docs/ai/foundation-frontend.md` §5 and `docs/ai/foundation-aspnet.md` §5.
- **Auth:** access token in memory, refresh token in sessionStorage; client checks are convenience only, the API enforces (`[Authorize]` by default).

## 5. What not to do

**Secrets and personal data**
- Never put a secret in a client-bundled env var (`VITE_*`) (enforced: rule D17).
- Never store personal data in browser storage. Allowed keys: `STORAGE_KEYS` in `src/constants/storage-keys.ts` (rule D15, review).
- Never name a real person in docs, plans, fixtures or tests; describe them by role or attributes.
- The AI never opens, reads, edits or prints `.env*` files, keys or `secrets/` (enforced: permissions + `guard-secrets` + `guard-bash` hooks). If a change needs a variable, name it and say what it's for; the developer adds it and lists it in `.env.example`.
- Never log tokens, request/response bodies, form values or personal data.

**Copyright, licences and legal** (detail: `docs/ai/legal-compliance.md`; procedure: `legal-review`)
- Write code for this project; never paste non-trivial code, text, images, fonts or data from outside the repo (other repos, answer sites, blogs, books, a former employer). If copying is truly needed: allow-listed licence only, notice kept, source in the header and in the registers (review: rules L1, L2; `legal-review`).
- Never remove or edit a `LICENSE`, `NOTICE` or copyright header (review).
- No dependency with a denied or unknown licence without an owner-approved exception in `legal.licenses.exceptions` (enforced: `check:licenses` in `check:all` and CI; `npm install` / `dotnet add package` ask first). State the licence when asking to add a package.
- Never use another company's name, logo, brand or product look as if affiliated (review).
- Personal data: collect only what the story needs; every new kind gets a *Personal data inventory* row (purpose, basis, retention) in `docs/ai/registers.md`; fixtures, seeds, tests, docs and screenshots use fictional data and `@example.com` (review: L4, L8; `legal-review`).
- Never store or hard-code card data; processor tokens only (enforced: rule L3).
- No analytics, tracking, session replay, non-essential cookies or third-party fonts/CDNs without consent gating and the owner's approval; no new third party receiving personal data without approval and a processor agreement (review: L5–L7).
- Never execute user-supplied code in the server process; never render user HTML unsanitised (review: L9; `docs/ai/legal-program.md` §4.1).
- The AI never states that anything is "legally compliant" or "won't get us sued". It reports what it checked and marks what a lawyer must decide `[CONFIRM: legal]`. Legal pages are drafts marked `DRAFT: needs legal review`; every control they describe is marked implemented (with `path:line`) or documented only (review).

**Access control**
- Client-side checks are not security. Say so in the PR if the server doesn't enforce it.
- Identity comes from the token, never from the request body or query.

**Code**
- No new libraries (UI, state, form, HTTP, ORM) without the owner's approval (`npm install` / `dotnet add package` ask first: permissions).
- Do not redesign existing screens unless the story asks.
- Do not copy code, names or domain terms from any work or employer repository (`work-*`). Patterns from them are rewritten generically (enforced: `npm run check:leaks`).
- Never weaken, skip or delete a test or assertion to make it pass (rules E1, E2; review).
- Root cause first: no workaround that hides another team's bug (field-name fallbacks, faked ids, client-side filtering for a missing endpoint, swallowed errors) unless the developer approves it and it carries a `TODO(<team>)`.

## 6. Do-not-touch areas

| Area | Why | Until |
|---|---|---|
| `vite.config.ts`, `backend/src/CodeAtlas.Api/Program.cs` | Every developer's local wiring | — |
| `src/api/client.ts`, `src/stores/auth-store.ts`, `backend/src/CodeAtlas.Api/Extensions/AuthExtensions.cs` | Shared behaviour for every screen and endpoint | — |
| `src/components/ui/` | shadcn primitives: regenerate, don't hand-edit (strip `dark:`) | — |
| `backend/src/CodeAtlas.Infrastructure/Persistence/Migrations/` | Applied migrations: add a new migration instead | — |
| `.env*`, `.harness-secrets/` | Local only; never commit, never read | — |

## 7. How to run and test

```
npm ci; dotnet restore backend/CodeAtlas.slnx
docker compose up -d db; dotnet run --project backend/src/CodeAtlas.Api; npm run dev
dotnet run --project backend/src/CodeAtlas.Api --launch-profile http-sqlite   # no Docker/Postgres: SQLite in App_Data/
dotnet run --project backend/src/CodeAtlas.Worker   # execution worker for C#/Python/SQL runs (needs Docker; same DB settings as the API)
npm run format               # frontend: Prettier on src/, always first before a commit
npm run ci:check             # frontend: type-check && lint && format:check, always second (same as CI)
npm test; dotnet test --solution backend/CodeAtlas.slnx
npm run check:compliance     # rules on the uncommitted diff, seconds
npm run check:licenses       # dependency licences vs legal.licenses (also a check:all gate)
npm run check:all            # all gates vs baseline (§8)
```
Windows: use Git Bash or PowerShell. `dotnet ef migrations add` needs `Database__Provider=Postgres` and a dummy `ConnectionStrings__App`.

## 8. Controls (gates)

**Rule: a change must not turn a passing gate red, and must not add a failure to a red gate.**

| Gate | Command | Baseline (development, 2026-11-30) | Blocks merge? |
|---|---|---|---|
| Types | `npm run type-check` | Pass | once CI is a required check |
| Lint | `npm run lint` | Pass (0 warnings) | |
| Format | `npm run format:check` | Pass | |
| Tests | `npm test`; `dotnet test --solution backend/CodeAtlas.slnx` | all pass, 0 known failures | |
| Dependency audit | `npm audit --omit=dev` | N findings | only when the lockfile changed |
| Dependency licences | `npm run check:licenses` | Pass (exceptions in `legal.licenses.exceptions`) | |

- Baseline lives in `scripts/gates-baseline.json`, measured with `npm run baseline:measure` (≥3 runs). Entries are only removed, never added to hide a failure.
- CI runs the same `check:all` (`.github/workflows/frontend.yml`, job `gates`); it blocks merges only once it is a required check. CI is two workflows, `frontend.yml` and `backend.yml`: after a harness re-install, delete the `ci.yml`, `quality-gates.yml` and `leak-guard.yml` it adds back (`docs/ai/foundation-tooling-ci.md` §5).

## 9. Context map

| If the task touches… | Read |
|---|---|
| Anything | This file; last 10 entries of `self-improve.md` (the SessionStart hook prints them); open questions in `docs/ai/registers.md` |
| A new feature/route/API module | `docs/ai/01-architecture.md`; `docs/ai/05-recipes.md`; `docs/ai/templates/` |
| An existing screen | its row in `docs/ai/02-route-catalog.md` |
| Tests | `docs/ai/03-test-coverage.md`; `docs/ai/06-e2e.md` |
| UI | `docs/ai/design-guideline.md`; review with `ui-review` |
| Data model | `docs/ai/erd/` (check freshness in `erd/CHANGELOG.md`) |
| Commits / PRs | `docs/ai/04-delivery-handover.md`; `docs/ai/06-story-to-pr.md` |
| Planned work | `docs/ai/plans/` |
| Dependencies, copied code or assets, personal data, cookies/tracking, payments, legal pages, user-run code (playground) | `docs/ai/legal-compliance.md`; `docs/ai/legal-program.md`; registers (inventory, third-party code) |

Rules for keeping context true:
- Treat docs as claims to verify. Code wins; fix the doc in the same PR.
- Cite `path:line`; mark guesses `[INFERRED]`; mark what only a lead can settle `[CONFIRM]`. Re-run a command before quoting a count (`claim-verification`).
- When a finding overturns a statement, search all docs for the old claim and fix every copy.

## 10. Workflow

Every story and every defect goes through the same loop. Skills live in `.claude/skills/`; the slash commands `/ground`, `/spec`, `/precommit`, `/review`, `/ship` run each stage; `/release` cuts a version.

| Stage | What happens | Done when |
|---|---|---|
| **1. Ground** | Read this file, the last 10 lessons, open questions and the docs the task touches (§9). Branch from the right base, in a worktree. **Ask** for the work item and any design doc/ERD (optional, but always ask). Check design-doc freshness (`docs/ai/erd/README.md`); if a provided design differs from the saved one, list the mismatches in a table and **stop** for a decision — neither wins by default. Compare the prompt with `docs/ai/plans/`: if one overlaps, name it and ask whether to use, update or remove it. Never use or delete a plan without the developer's say-so. | You can name the files, flows and risks the change touches. |
| **2. Spec** | Read the work item (tracker skill `get`). Write the four-part spec with **`spec-writer`**. Post it to the work item (**approval required**). | The developer approved the spec. |
| **3. Implement** | **Root cause first:** say which side the real fix belongs on (client/server, this repo/another team) and why. **Defects: the failing test comes first** (below), and every fix comes with a root cause analysis (`04-delivery-handover.md` §5). Smallest change that meets the criteria. **Before committing:** `npm run format`, then `npm run ci:check` (frontend; fix every failure), then `npm run check:compliance`, fix its violations, then `compliance-audit` diff mode on the files it lists under "Needs structural audit". Then suggest the commit message (`04-delivery-handover.md` §2). | Criteria met in code; compliance clean. |
| **4. Review** | **`pr-reviewer-checklist`** and **`adversary`** (subagents `reviewer` and `adversary` give a fresh context), plus `ui-review` for UI and `legal-review` when the change adds a dependency, copies outside code or media, or touches personal data, consent, payments, legal pages or user-run code. The developer reviews the findings and confirms the fail → pass evidence is genuine; **the AI never approves its own work**. | Developer approval; no open HIGH. |
| **5. Ship** | `npm run check:all` shows no regressions; paste its summary into the PR. Add the change under `## [Unreleased]` in `CHANGELOG.md`. After the commit: status update; when push is permitted: check for merge conflicts with the target first, every time (`06-story-to-pr.md` §11), then the PR description (`04-delivery-handover.md`). Link the PR and move the work item with the tracker skill (**approval for each write**). | Merged. |
| **6. Reflect** | One line in `self-improve.md` if anything surprised you. Safety lessons also go into this file in the same PR. | Entry added, or nothing new learned. |

### Reproduce first: every defect

1. **Spec:** write a test that reproduces the defect.
2. **Baseline:** run it; it must fail **the same way the defect does** (same wrong value, status or error), not for an unrelated reason (compile error, wrong selector).
3. **Fix.**
4. **Re-run the same test, unchanged:** it passes. Run the gates.
5. **Review:** the reviewer sees both runs and the root cause analysis.
6. **Ship:** the test joins the permanent suite.

If an automated test is genuinely impractical, say why in the PR and give a scripted manual check with expected results.

| Defect lives in | Test type |
|---|---|
| A component, hook or API module | unit/integration test under `src/test/<module>/<feature>/` (frontend) or `backend/tests/` |
| A user journey across screens | E2E test with a screenshot per step (`docs/ai/06-e2e.md`) |
| Another repo | that repo's test framework |
| A QA case | its steps are the test script; cite the case ID |

### Other skills to use

| When | Skill |
|---|---|
| Before writing "confirmed", "none", "all", "every" or any count | `claim-verification` |
| A test fails and you do not yet know why | `triaging-test-failures` |
| Cutting, recording or publishing a release | `release-versioning` (version branch + `CHANGELOG.md` + version tag / GitHub Release) |
| The task touches domain terms or rules | `domain-context` |
| Reading or updating a work item | `github-issues` / `azure-boards` (every write needs approval) |
| Checking a file, screen or module for compliance | `compliance-audit` (reports; changes code only when asked) |
| A dependency, copied code or media, personal data, cookies, tracking, payments, legal text or user-run code; "can we use this?", "is this legal?" | `legal-review` (reports risks; never declares compliance) |
| Adding legal pages, content licensing, privacy requests, a takedown workflow or a code sandbox | `legal-program` (phased; `docs/ai/legal-program.md`) |
| A screen's look, layout or accessibility | `ui-review` (always); optional `impeccable` (`/impeccable critique|audit|polish <target>`), `accessibility`, `web-quality-audit`, `make-interfaces-feel-better`, `frontend-design`, `ui-ux-pro-max`. The guideline wins every conflict |
| Backend performance or a new endpoint | `optimizing-ef-core-queries`, `analyzing-dotnet-performance`, `dotnet-webapi` (advisory: the project's controllers, envelope and `ef-migration-guard` win); `microbenchmarking` only in an owner-approved benchmark project |
