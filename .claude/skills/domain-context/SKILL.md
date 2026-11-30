---
name: domain-context
description: <Domain> terms (<list the key jargon users and tickets actually use>) and where they live in code. Use whenever a task, spec or review touches <domain> data or rules.
---

# Domain context: <domain>

> Measured on `<branch>` @ <short-sha>, <YYYY-MM-DD>. Owner: <domain owner role>. Update when: a term, rule or sensitive field is added or its code location moves.

**This is a template.** Fill every `<placeholder>`, rename the folder if you like (keep `name:` in sync), and delete this paragraph. Keep the `description` full of the words people really type — it is what makes the skill fire.

## 1. How to use

- Definitions are vocabulary only. Every rule needs a source in the task (story, code, or the domain owner).
- Rules in §4 are `[CONFIRM]`: never implement one unless it is confirmed, with numbers, by the source named there.
- Never invent a rule, rate, threshold, form number or legal reference. Missing → open question (§6).
- Never put real data in examples; use obviously fake values (`Jane Example`, `ACME-0001`, `2099-01-01`).

## 2. Organisation model → code

| Concept | Meaning | Entity / table | Where in code (`path:line`) |
|---|---|---|---|
| <e.g. Tenant> | <one line> | `<Entity>` / `<table>` | `<path:line>` |

## 3. Glossary

| Term | Meaning | Where in code (`path:line`) |
|---|---|---|
| <term> | <plain-words meaning> | `<path:line>` or "not in code" |

## 4. Common rules (all `[CONFIRM]`)

| # | Area | Rule summary | Source | Status in code |
|---|---|---|---|---|
| 1 | <area> | <what the rule says> | <document / person-role / ticket> | Not found / Partial (`path:line`) / Differs (`path:line`) |

## 5. Sensitive data map

| Data | Where it lives (entity, API, screen) | Handling rules |
|---|---|---|
| <e.g. national ID number> | `<entity.field>`, `<endpoint>`, `<screen>` | never log; mask in lists; no browser storage; ownership check on read |

## 6. Ask before assuming

1. <A question only the domain owner can answer.>
2. …
