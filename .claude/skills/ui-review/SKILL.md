---
name: ui-review
description: Audit a screen, component or UI change against the project design guideline (docs/ai/design-guideline.md), accessibility and the CLAUDE.md UI rules. Use when reviewing a frontend PR or branch, before handing off UI work, or when asked to critique, audit or polish a screen. Review only; it changes code only when asked.
---

# UI review

Audits a screen against **`docs/ai/design-guideline.md`** (the project's design standard), accessibility, and `CLAUDE.md`. Written for the harness as a reviewable, in-repo replacement for third-party audit skills that download and run unreviewable binaries.

## Inputs

- **Scope:** a route, a page folder, a component, or the diff of a branch or PR. If none is given, review the files changed on the current branch against its base.
- **Mode:** `quick` (primary path, HIGH and MEDIUM findings only, at most 5) or `full` (everything in scope, at most 20). Default `full`.

## Process

1. Read `docs/ai/design-guideline.md` and `CLAUDE.md` §3–6. Find the screen's row in `docs/ai/02-route-catalog.md` (real, placeholder, mock or client-only).
2. Read the screen's code: the page entry, its components and modals, and the API module it uses.
3. Walk every checklist section below. For each, note the evidence you inspected (`path:line`).
4. If the dev server is running and you can drive a browser, check the states the code cannot prove: focus order, contrast, responsive widths, loading/empty/error. Otherwise mark those checks **Not verified**.
5. Optional helpers if installed: `ui-ux-pro-max` for a focused accessibility or pattern query (`python -B .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain ux -n 3`); `impeccable` (`critique` for a scored UX review, `audit` for accessibility, performance and responsive checks; instructions only, no detector); `accessibility` for WCAG detail; `make-interfaces-feel-better` for small-detail polish. **The guideline wins every conflict.**
6. Report in the format below. Do not edit code unless the user asked for fixes.

## Checklist

Every value below ("the guideline's …") is defined in `docs/ai/design-guideline.md`; quote it in findings.

**Brand and colour**
- Colours come from theme tokens that map to the guideline palette; no raw hex in components.
- The primary colour only for main actions and active states; any signature gradient or accent only where the guideline allows.
- Table action and icon buttons use the guideline's soft/pastel tokens; strong danger colour only for the guideline's critical actions.
- Status badges use the guideline's status colours. Meaning is never carried by colour alone.
- Correct logo variant for the background.

**Typography and shape**
- The guideline's typeface, sizes and weights.
- Radii per the guideline table (buttons, inputs, cards, tables on the wrapper only, modals, badges).
- Tone and motion as the guideline sets them: no decorative or attention-seeking motion in a formal app; restrained shadows.

**Icons**
- The guideline's one icon library; consistent size and stroke on one surface.
- Every icon-only button has an `aria-label`; an icon never replaces a label when the action could be ambiguous.

**Tables**
- Server paging; the guideline's default page size and options; pager position as the guideline says.
- No whole-table loads in new code (`CLAUDE.md` §5).
- Search, filters and sorting where the list is long; consistent column order; readable row height.
- Empty state with a clear message and next action; loading and error states present.
- Tablet: secondary columns scroll; mobile: stacked cards when needed.

**Modals, drawers and forms**
- Modal sections in the guideline's order (e.g. Summary, Details, Attachments, Actions, Audit last). Long content scrolls the body while title and primary actions stay visible.
- Drawers for quick review; full pages for complex editing.
- Forms grouped into sections, with labels, required indicators, helper text and field-level validation messages.
- Confirmation before destructive, status-changing, access-changing, bulk and irreversible actions.

**Accessibility**
- Keyboard: every control reachable and operable; logical focus order; visible `:focus-visible` style; focus moves into and back out of modals.
- Contrast at least 4.5:1 for text, 3:1 for large text and UI boundaries.
- Semantic elements (`button`, `table`, headings in order) or correct ARIA; images that carry meaning have alt text.
- Hit areas at least 40×40px on desktop, 44×44px on touch layouts.

**Privacy and security (`CLAUDE.md` §5)**
- Financial details, identification numbers and credentials are masked or hidden by permission.
- No personal data written to browser storage; no `console.*`; no secret in a client-bundled env var.
- Role-based visibility is not the only control: if the server does not enforce the permission, say so as a finding.

**Consistency with the codebase**
- Uses the project's UI primitives, shared API client and module pattern. No new UI, form, state or icon library.
- Existing screens: findings about the whole screen's style are reported, not fixed, unless the story is about that screen's design.

## Output format

```
## UI review: <scope> (<mode>)
Guideline: docs/ai/design-guideline.md · Screen status: <real | placeholder | mock | client-only>

| Area | Evidence inspected | Result |
|---|---|---|
| Brand and colour | <files/lines, states> | <n findings | Clear | Not verified: reason> |
| … one row per checklist section … |

### Findings
| Severity | Location | Guideline / rule | Now | Should be | Why it matters |
|---|---|---|---|---|---|

### Not verified
- <check> — <why, and what would verify it>

### Verdict
Block (any HIGH) | Needs changes (MEDIUM/LOW only) | Approve (nothing actionable)
```

Severity: **HIGH** blocks or misleads a user, breaks accessibility, exposes personal data, or lets a critical action run without confirmation. **MEDIUM** is a visible inconsistency with the guideline or a usability problem. **LOW** is isolated polish (`full` mode only). Consolidate a repeated issue into one row listing every location. Never claim a check you did not perform.
