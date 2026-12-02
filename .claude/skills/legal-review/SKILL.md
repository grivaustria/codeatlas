---
name: legal-review
description: Review a change for legal risk before it ships — dependency licences, copied code or assets, copyright and licence notices, trademarks, personal data (collection, inventory, retention, logs, fixtures, processors), cookies and tracking consent, payments, accessibility, consumer, marketing and AI-disclosure rules, and execution of user-submitted code. Use in Stage 3/4 whenever a diff adds a dependency, copies outside code or media, touches personal data, auth, consent, payments, legal pages or user-run code, and when asked "is this legal", "can we use this library", "are we GDPR/privacy compliant", "could we get sued". Reports risks; never declares anything legally compliant.
---

# Legal review

The rules are in `CLAUDE.md` §5 and `docs/ai/legal-compliance.md`. This skill applies them to a change. **It is not legal advice and never says a change "is compliant" or "won't get us sued".** It says what it checked, what it found, and what a person must decide (**[CONFIRM: legal]**).

## How to run it

1. **Scope.** `git diff <base>...HEAD --stat`, then the diff. Read `docs/ai/legal-compliance.md` §0 (the project's legal profile). If §0 is unfilled, say so: the review then assumes a proprietary product with users in any market, and lists the unanswered profile questions as findings.
2. **Run the scripts; don't repeat them by hand.**
   - `npm run check:licenses` (or `node scripts/check-licenses.mjs`). Every DENY is HIGH; every REVIEW/UNKNOWN is a question for the owner.
   - `npm run check:compliance -- --base <base>`. Read every `L*` line (L1–L9).
3. **Walk the checklist below** on the changed files. Open each file; cite `path:line`.
4. **Report** in the format at the end.

## Checklist

**Dependencies (§2)**
- Each added or upgraded package: licence (from `check:licenses`), whether the owner approved it, and whether a REVIEW licence's conditions are met (MPL: modified files stay open; LGPL: dynamic linking, replaceable). Licence-bearing assets inside packages (fonts, icons) checked separately.
- Distributed builds: is the notices file (`check:licenses -- --notices`) part of the release?

**Copied code, text and media (§1, §3)**
- Any `L1` (licence or copyright header) or `L2` (outside-source link) hit: where did the code come from? Is the licence allow-listed? Is the notice kept and a *Third-party code and assets* row added in `docs/ai/registers.md`?
- Code that looks lifted (unusual names, foreign comment style, a famous algorithm verbatim, a former employer's patterns): ask. Treat it as copied until shown otherwise.
- Images, icons, fonts, sample data, copy text: original or licensed, and recorded.
- No third-party name, logo, trade dress or brand used as if affiliated.
- No `LICENSE` / `NOTICE` / copyright header removed or edited.

**Personal data (§4)**
- New fields or stores that hold personal data: needed by the story? Row in the *Personal data inventory* (purpose, basis, retention, recipients)? Retention and deletion path? Covered by export and erasure?
- `L4` hits: fixtures, seeds, tests, docs and screenshots use fictional data (`@example.com`, test card numbers).
- `L8`, `D17` hits: no personal data, tokens or bodies in logs or error messages; nothing in URLs or analytics events.
- New third party receiving personal data (SDK, API, AI provider, region change): owner approval, processor agreement, privacy notice entry. **[CONFIRM: legal]**
- Sensitive or children's data, or automated decisions about people: stop; needs a decision and **[CONFIRM: legal]**.

**Consent, cookies and tracking (§4.2 rule 9)**
- `L5`, `L6`, `L7` hits: strictly necessary, or loaded only after consent? Listed in the cookie notice? Third-party fonts and CDNs replaced by self-hosted copies?

**Other regimes (§5)**
- Payments: `L3` hits are HIGH; card data only through the processor's tokens.
- Accessibility: UI changes ran `ui-review` (WCAG 2.2 AA).
- Consumer: no dark patterns; prices, renewals and cancellation are clear.
- Marketing: consent and unsubscribe for marketing messages.
- AI features: users told they are dealing with AI; no personal data to a provider without an agreement.
- User-run code (`L9`): never executed in the API process; sandboxed per `docs/ai/legal-program.md` §4.1, or not shipped. Raw HTML from users is sanitised or not rendered.
- Legal text: drafts only, marked `DRAFT: needs legal review`, consistent with the inventory, the processors and the cookies actually set; every control it describes marked implemented (with `path:line`) or documented only.

## Output

```
## Legal review: <branch or PR> → <base>   (not legal advice)
Profile: <filled | missing: list the unanswered §0 questions>
| Area | Result | Evidence |
|---|---|---|
| Dependency licences | OK / n findings | check:licenses: <summary line> |
| Copied code and assets | … | L1/L2 hits: … |
| Personal data | … | inventory rows: … |
| Consent and tracking | … | |
| Other regimes | … | |

### Findings
| Severity | Location | Rule | Finding | Suggested fix |

Implemented safeguards: <control → path:line>
Documented only: <policy with no control yet>
[CONFIRM: legal]: <each question a qualified person must answer>
Not checked: <list, with why>

Verdict: Block (any HIGH) | Needs owner decision | No legal findings in what was checked
```

HIGH: a denied licence without an exception; copied code or media without an allowed licence and notice; a removed licence notice; real personal data in code, fixtures or logs; a card number; tracking before consent; personal data sent to a new third party without approval; user code executed in the server process. Never write "compliant": the strongest verdict is "No legal findings in what was checked".
