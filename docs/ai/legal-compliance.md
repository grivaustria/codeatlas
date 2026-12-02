# Legal compliance: copyright, licences, personal data and other regimes

> Measured on `<branch>` @ <short-sha>, <YYYY-MM-DD>. Owner: <owner>. Update when: the product's markets, users, data or distribution model change, a dependency licence exception is approved, or counsel gives new advice.

**This is not legal advice.** It is a set of engineering guard rails that keep the most common legal risks of AI-written changes out of the codebase: copied code, incompatible licences, misused personal data, missing consent, inaccessible screens, and borrowed brands. It lowers risk; it can't remove it. Where a rule below says **[CONFIRM: legal]**, only the owner (with a qualified lawyer where the stakes call for one) can decide.

The rules are in `CLAUDE.md` §5. This document holds the detail. Two skills carry the procedure: `legal-review` checks each change, and `legal-program` builds a product's legal features (legal pages, content licensing, privacy requests, takedown workflow, sandboxed code execution) by the phased playbook in `legal-program.md`, with page drafts in `templates/legal/`. The mechanical checks are `npm run check:licenses` (in `check:all`) and the `L*` rules in `check:compliance`.

## 0. Project legal profile

Fill this in once; `legal-review` reads it.

| Question | Answer |
|---|---|
| Who uses the product and where (countries / states)? | <e.g. businesses in the EU and the Philippines; public sign-up worldwide> |
| Privacy laws that apply (§4.1) | <e.g. EU GDPR, PH Data Privacy Act; "none: no personal data" only if truly none> |
| Does it process special-category / sensitive data? | <none / health / biometrics / government IDs / financial / children's data> |
| Distribution model | <SaaS (network use) / distributed binary or app / internal tool / open source under X> — drives the licence policy (§2) |
| The project's own licence | <proprietary, all rights reserved / MIT / …> (`LICENSE` at the repo root) |
| Payments | <none / via processor X (tokens only)> |
| Third parties that receive personal data (processors) | <hosting, email, analytics, error monitoring, AI APIs, …> — each needs a data processing agreement |
| Legal pages the product shows | <privacy notice, terms, cookie notice, licence notices, accessibility statement> |
| Accessibility target | WCAG 2.2 AA (minimum WCAG 2.1 AA) |

## 1. Copyright and code provenance

Copyright protects code, text, images, fonts, audio, video, data sets and documentation the moment they're written. Using them without a licence is infringement, even if they're publicly visible. **No licence means all rights reserved**, not "free to use".

Rules:

1. **Write it, don't copy it.** New code is written for this project. Never paste non-trivial code (roughly: more than a few lines, or any distinctive algorithm or structure) from another repository, website, book, course, blog, answer site or a former employer's codebase.
2. **When copying is genuinely needed,** the source's licence must be on the allow list (§2), and the attribution travels with it:
   - Keep every existing copyright and licence header untouched.
   - Add a header comment with the source URL, the commit or version, the author and the licence: `// Adapted from <url> @ <commit> (<licence>, © <year> <author>)`.
   - Add a row to *Third-party code and assets* in `docs/ai/registers.md`.
   - Whole components go in a vendored folder with their `LICENSE` and, for Apache-2.0, their `NOTICE` (this kit's `third-party*` skill folders are the model).
3. **Answer-site snippets** (Stack Overflow, Stack Exchange) are CC BY-SA: attribution plus share-alike, which is wrong for proprietary code. Learn from them; write your own version. GitHub gists and blog posts carry their author's copyright unless they state a licence.
4. **AI output that reproduces a recognisable source** (same names, comments, structure and quirks as a known project) is treated as copied. Rewrite it from the specification, or treat it as a third-party snippet under rule 2.
5. **Never remove or edit** a `LICENSE`, `NOTICE`, `COPYING`, `AUTHORS` or copyright header, in vendored code or anywhere else.
6. **Former employers and clients:** their code, schemas, documents, names and internal terms are confidential and often their copyright. Never copy them or reconstruct them from memory.
7. **Text and media:** don't copy documentation, articles, marketing copy, song lyrics, book passages, screenshots of other products, or images found on the web into the product, the docs or test data. Use original text or placeholders (Lorem ipsum).

Enforced: `check:compliance` flags added licence or copyright headers (`L1`) and outside-source links (`L2`) for review; `legal-review` and `pr-reviewer-checklist` check provenance. Nothing can detect copying with certainty: the rule is the guard.

## 2. Dependency licences

Every package a project ships is a licence the project accepts. `npm run check:licenses` reads the npm lockfile (and, for .NET, `obj/project.assets.json` plus the local NuGet cache) and sorts every production dependency, including transitive ones, into **allow / review / deny** using `legal.licenses` in `scripts/harness.config.json`.

| Class | Licences (SPDX ids; defaults in `check-licenses.mjs`) | Meaning |
|---|---|---|
| **Allow** | MIT, MIT-0, ISC, BSD-2-Clause, BSD-3-Clause, 0BSD, Apache-2.0, Unlicense, CC0-1.0, Zlib, BSL-1.0, BlueOak-1.0.0, Python-2.0, PSF-2.0, CC-BY-3.0/4.0, OFL-1.1, X11, PostgreSQL, W3C, Unicode | Permissive. Keep the copyright notice; ship notices with any distributed build (`--notices`) |
| **Review** | MPL-*, LGPL-*, EPL-*, CDDL-*, CC-BY-SA-*, MS-PL, MS-RL, Artistic-*, WTFPL, JSON, Hippocratic-*, a bare "BSD", "SEE LICENSE IN …", a NuGet licence URL or file, anything unknown | Weak copyleft or unusual terms. Usable, with conditions (keep modified files open, dynamic linking only, attribution). The owner approves each one as an exception |
| **Deny** | GPL-*, AGPL-*, SSPL-*, EUPL-*, OSL-*, BUSL-*, Elastic-*, Commons-Clause, CC-BY-NC-*, CC-BY-ND-*, PolyForm-*, UNLICENSED | Strong/network copyleft or non-commercial/source-available terms that conflict with a proprietary product. AGPL and SSPL reach SaaS products too |

- **Distribution model matters.** An internal tool that is never distributed can usually use GPL; a SaaS product can't use AGPL/SSPL; a distributed app can't use GPL without opening its own code. If the project's own licence is open source, the deny list changes. Set the lists for the project once, as a decision in `docs/ai/registers.md`. **[CONFIRM: legal]**
- **Dual licences** (`MIT OR GPL-3.0`) pass if any alternative is allowed; `AND` needs every part allowed.
- **Exceptions** are the baseline: `legal.licenses.exceptions` lists each approved package with the licence, the reason, who approved it and when. `check:licenses` fails only on denied or (when `unknown` is `deny`) unknown licences that have no exception, so existing debt is recorded once and never blocks again.
- **New dependencies** already need the owner's approval (`CLAUDE.md` §5; `npm install` / `dotnet add package` ask first). Run `check:licenses` before asking, and state the licence in the request.
- **Notices.** Most licences, permissive ones included, require their copyright and licence text to ship with any distributed copy (a downloadable app, a container image given to a customer, a bundled front end). `npm run check:licenses -- --notices THIRD-PARTY-NOTICES.md` writes the list, with licence texts where the package includes one. For a **web front end**, generate a plain-text file the site serves on every build: `node scripts/check-licenses.mjs --ecosystem npm --notices public/third-party-notices.txt` (a `.txt` target is plain text), list in `legal.notices.include` the dev packages whose code still ships in the bundle (CSS frameworks the bundler inlines, the bundler's runtime helpers), and for a package that ships no licence file, add its upstream text as `scripts/notices/<name>.txt` (`/` as `__`), recording where it came from. Link the file from the site footer.
- **Assets inside packages** (icon sets, fonts, images) can carry a different licence from the code. Check the package's licence file, not only the `license` field.
- **AI models and data sets** have licences too (some forbid commercial use or certain uses). Treat them like dependencies.

## 3. Assets, brands and content

- **Fonts:** self-host fonts under OFL-1.1 or another allow-listed licence. Desktop font licences usually don't cover web embedding. Loading fonts from a third-party CDN sends every visitor's IP address to that provider; a German court fined a site for exactly this (LG München I, 3 O 17493/20, 2022). Flagged by `L7`.
- **Icons and images:** use the project's one icon library (allow-listed licence) or images the project owns or licensed. No images from search results, no stock photos without a licence record, no screenshots of other products. AI-generated images: check the generator's terms and record them.
- **Trademarks and trade dress:** never use another company's name, logo, product name, colour scheme or recognisable UI in a way that suggests an affiliation or endorsement, and never imitate another product's look. Name third-party services only factually ("Sign in with <provider>"), following that provider's brand guidelines.
- **Data sets and maps:** open data has licences (ODbL needs attribution and share-alike for derived databases; map tiles need the provider's attribution). Record them in the register.
- **Scraping and third-party APIs:** respect each API's terms (rate limits, caching limits, attribution, no resale, field-of-use limits). Never scrape a site whose terms forbid it, and never bypass a technical access control.
- **User-generated content:** if users can upload or publish content, the product needs terms that grant the licence it needs, a way to report infringing or illegal content (DMCA / EU Digital Services Act notice-and-action), and a takedown process. **[CONFIRM: legal]**

## 4. Personal data and privacy

Personal data is any information about an identifiable person: names, emails, phone numbers, addresses, IDs, IP addresses, device identifiers, cookies, location, photos, voice, and anything linked to an account. **The audit columns `DeviceName` and `IPAddress` are personal data too.**

### 4.1 Laws that may apply

The product's users decide which apply, not where the company sits. Record the applicable ones in §0.

| Law | Where | Notable engineering points |
|---|---|---|
| GDPR / UK GDPR | EU, EEA, UK residents | Lawful basis per purpose, data subject rights (access, rectification, erasure, portability, objection), privacy by design and default, records of processing, breach notice to the authority within 72 h, transfer safeguards outside the EEA, DPIA for high-risk processing |
| ePrivacy Directive / PECR | EU / UK | Consent **before** any non-essential cookie, pixel, local-storage key or fingerprinting; consent to marketing email |
| CCPA / CPRA and other US state laws (VA, CO, CT, UT, TX, …) | US residents | Notice at collection, right to know, delete and correct, "Do Not Sell or Share" and Global Privacy Control signals, sensitive-data limits |
| COPPA | Children under 13 in the US | Verifiable parental consent; GDPR Art. 8 sets 13–16 in the EU |
| HIPAA, GLBA, FERPA | US health, financial, education data | Sector rules; business associate agreements; usually **[CONFIRM: legal]** |
| Data Privacy Act of 2012 (RA 10173), its IRR and National Privacy Commission (NPC) issuances | Philippines | Data subject rights (informed, object, access, rectification, erasure or blocking, damages, portability), a data protection officer, registration of processing systems where the NPC's thresholds apply, 72 h breach notice to the NPC and affected subjects (NPC breach-management circular). Exact duties: **[CONFIRM: legal]** |
| PIPEDA / Quebec Law 25 | Canada | Consent, privacy impact assessment for transfers (Quebec) |
| LGPD | Brazil | GDPR-like rights and lawful bases |
| PDPA | Singapore, Thailand | Consent, notification and do-not-call rules |
| DPDP Act 2023 | India | Notice and consent, data principal rights |
| APPI | Japan | Purpose specification, third-party transfer records |
| Privacy Act 1988 (APPs) | Australia | Notifiable data breaches |

### 4.2 Rules for every change

1. **Minimise.** Collect, store, show and send only the fields the story needs. No "might be useful later" columns. Optional fields stay optional.
2. **Inventory.** Each new kind of personal data gets a row in *Personal data inventory* in `docs/ai/registers.md`: what, why (purpose), lawful basis, where it is stored, who receives it, retention. No row, no column.
3. **Retention.** Every personal-data store has a retention period and a deletion path (a scheduled purge, anonymisation, or deletion when the account closes). Logs and audit columns included.
4. **Rights.** The data model must make access/export, correction and erasure possible: find all of a person's data by their id; prefer soft-delete plus a purge job, or anonymisation, over orphaned copies. Backups age out on their own schedule.
5. **Security.** TLS everywhere; passwords hashed with a slow algorithm (the foundation's hasher); secrets in the environment; least-privilege access; record-level authorisation checks (`CLAUDE.md` §5); sensitive fields masked in the UI and encrypted at rest where the law or contract requires it.
6. **No personal data where it doesn't belong:** never in logs, error messages, URLs or query strings, analytics events, browser storage (`D15`), client-bundled env vars, AI prompts, tickets, PR descriptions, commit messages or screenshots.
7. **Fictional data only** in fixtures, seeds, tests, demos, docs and screenshots: `@example.com` / `.test` addresses (RFC 2606), obviously fake names, phone numbers from reserved test ranges, processor test card numbers. Never copy production data to a lower environment without an approved anonymisation step. Flagged by `L4`.
8. **Processors and transfers.** Any new third party that receives personal data (email, SMS, analytics, error monitoring, AI or ML APIs, hosting region changes) needs the owner's approval, a data processing agreement, an entry in the privacy notice, and a transfer safeguard if the data leaves the users' region. **[CONFIRM: legal]**
9. **Consent before tracking.** No analytics, advertising, session-replay or social pixels, and no non-essential cookies or storage keys, until the user consents; consent is as easy to withdraw as to give; honour Global Privacy Control where US state law applies. Strictly necessary cookies (session, CSRF, load balancing, the consent choice itself) need no consent but go in the cookie notice. Flagged by `L5` and `L6`.
10. **Sensitive data** (health, biometrics, government IDs, precise location, financial account data, children's data, sexual orientation, religion, political views, union membership, criminal records) only with an explicit decision in the registers and **[CONFIRM: legal]**.
11. **Breach readiness.** Audit logs record who accessed or changed personal data; an incident must be detectable and reportable within 72 hours.
12. **Automated decisions** that significantly affect people (credit, hiring, access to services) need human review and an explanation path (GDPR Art. 22, EU AI Act). **[CONFIRM: legal]**

## 5. Other regimes that touch code

| Area | Rule | Where it's checked |
|---|---|---|
| **Accessibility** (ADA, Section 508, European Accessibility Act from 28 June 2025, EN 301 549, and many national laws) | Every screen meets WCAG 2.2 AA (minimum 2.1 AA): keyboard use, labels, contrast, focus, alternatives for non-text content, no meaning by colour alone. Public products publish an accessibility statement | `ui-review`, `design-guideline.md` |
| **Payments** (PCI DSS) | Never store, log or send through our servers a full card number, CVV or magnetic-stripe data. Use the processor's hosted fields or checkout and store only its tokens and the last four digits | `L3` (violation), review |
| **Consumer protection** (FTC Act, EU Unfair Commercial Practices Directive, Digital Services Act, auto-renewal laws) | No dark patterns: no pre-ticked consent or add-ons, no hidden costs, no confirm-shaming, cancellation as easy as sign-up, clear total price, renewal terms shown before purchase | `ui-review`, `legal-review` |
| **Electronic marketing** (CAN-SPAM, CASL, PECR / ePrivacy) | Marketing messages only with consent (opt-in where required), a working one-click unsubscribe, sender identification. Transactional messages stay transactional | `legal-review` |
| **AI features** (EU AI Act, state AI laws, FTC) | Tell users when they talk to an AI or see AI-generated content; label synthetic media; no prohibited practices (manipulation, social scoring, emotion recognition at work or school); log enough to explain outputs; don't send personal data to an AI provider without a processor agreement | `legal-review` |
| **Export control and sanctions** | Use the platform's standard crypto libraries only, never home-made crypto; no features that serve sanctioned regions or parties when the business is in scope. **[CONFIRM: legal]** | review |
| **Electronic signatures and records** (ESIGN, UETA, eIDAS) | If the product captures agreement or signatures, keep the consent, the signed version, a timestamp and integrity proof | `legal-review` |
| **Legal pages** (privacy notice, terms, cookie notice, accessibility statement, licence notices) | The AI may draft them only as clearly marked drafts (`DRAFT: needs legal review`), never presents them as final, and keeps them in sync with the inventory (§4) and the notices file (§2) | `legal-review` |
| **Philippine IP and e-commerce** (RA 8293 Intellectual Property Code; RA 11967 Internet Transactions Act of 2023, where the product is a covered online platform, marketplace or merchant) | Copyright attaches on creation (computer programs included): §1 applies. Whether RA 11967 covers the product, and what it then requires (seller and platform information, complaint handling, takedown cooperation), is **[CONFIRM: legal]**; never assume it does or doesn't | `legal-review`, `legal-program` |
| **Executing user-submitted code** (code playgrounds, plug-ins, formula or template engines) | Never run it in the application server's process or with its credentials. Sandbox it: isolated runtime, time, memory and CPU limits, no network, no filesystem, no secrets, per-user isolation, output rendered as text or in a sandboxed cross-origin frame. If that isn't possible, don't ship execution: document the limitation and the target architecture (`legal-program.md` §4) | `L9`, `legal-program`, `adversary` |
| **Open-source releases** | If this project is published as open source: a `LICENSE` file, compatible dependency licences, no secrets or third-party confidential material in the history, and a contribution policy (DCO or CLA) | `legal-review` |

## 6. What the AI does and never does

- **Never claims** a change is "legally compliant", "GDPR-compliant", "licence-safe" or "won't get us sued". It says what it checked, what it found, and what still needs a person: `Checked: … / Not checked: … / [CONFIRM: legal]: …`.
- **Stops and asks** before: adding a dependency outside the allow list, copying any outside code or asset, adding a personal-data field, sending data to a new third party, adding tracking or non-essential cookies, touching payment, authentication or consent flows, or writing legal text.
- **Flags, doesn't guess:** when it's unsure whether something is copied, licensed or personal data, it treats it as if it were and asks.
- **Leaves a trail:** every exception, approval and copied snippet is recorded (config exceptions, register rows, header comments), so the project can show its diligence later.

## 7. Enforcement map

| Rule | Enforced by |
|---|---|
| Dependency licences | `check:licenses` (gate in `check:all`, so CI); `npm install` / `dotnet add package` ask first (permissions) |
| Copied code and licence headers (`L1`, `L2`) | `check:compliance` (review), `legal-review`, `pr-reviewer-checklist` |
| Card numbers (`L3`) | `check:compliance` (violation; blocks the commit through the Stop hook and CI review) |
| Real-looking personal data in code and fixtures (`L4`) | `check:compliance` (review) |
| Tracking and telemetry SDKs (`L5`), cookies (`L6`), third-party CDNs and fonts (`L7`) | `check:compliance` (review), `legal-review` |
| Personal data in log calls (`L8`) | `check:compliance` (review); `D15`, `D17` for browser storage and the console |
| Dynamic code execution and raw HTML (`L9`) | `check:compliance` (review), `adversary` |
| Secrets | `guard-secrets` and `guard-bash` hooks, `D17`, `D19` |
| Inventory, retention, consent, accessibility, consumer and AI rules | `legal-review`, `ui-review`, `pr-reviewer-checklist`, owner decision |
