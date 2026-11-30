# ERDs / schema (design)

> **Versions, authors and dates:** see [CHANGELOG.md](CHANGELOG.md). Its newest entry is the **Last updated** date; a copy older than **<N> days** is stale (`04-delivery-handover.md` §0).

Extracted from `<design source, e.g. the system design diagram>`. One file per module. These record **design intent**: treat them as claims to verify against the server code, which wins where they differ (`CLAUDE.md` §9).

| File | Source page | Tables | Links | Lookup lists |
|---|---|---|---|---|
| `<module>.md` | <page name> | <n> | <n> | <n> |

How to read them:
- Each table lists its key marker (`PK`, `FK`, `UQ`) and column name; `Note` holds annotations such as `nullable` or `lookup`.
- `Links` come from the diagram's connectors; when they carry no cardinality, mark them `[INFERRED]`.
- Names keep the source spelling, typos included.

## Versioning

Version information lives **only** in [CHANGELOG.md](CHANGELOG.md). File names never carry a version, and the module files carry no version, author or date. Old versions are read from git (`git log -- docs/ai/erd/`).

- **Set N:** goes up by 1 on every update that changes content. One set matches one revision of the design source.
- **Module version `vMAJOR.MINOR`:** MAJOR for a breaking change (table, column or link removed or renamed; a key changed; a lookup value removed or renamed). MINOR for an additive change (new table, column, link, lookup value, or a changed note). Unchanged modules keep their version.
- **Who and when:** every entry records a role or handle (never an email or a personal name) and the date and time with time zone. The freshness rule compares the date only.
- **Citing a version:** specs, plans and the mismatch table cite `erd/<file>.md v<x.y>`.

## Update procedure

Update when the design source has a new revision, when the newest changelog entry is older than the freshness limit, or when a developer chooses "update `erd/` to match".

1. **Branch:** a work branch; the update is its own change, never part of a feature commit.
2. **Get the source:** the latest design; note its revision.
3. **Extract:** re-run the extraction, overwriting the module files.
4. **Diff and classify:** `git diff docs/ai/erd/`; label each change breaking or additive. If nothing changed, go to step 6.
5. **Record a new set** in CHANGELOG.md: `## Set N — <YYYY-MM-DD HH:mm TZ> — <role> — source rev <r>`, a table `Module | From → To | Change | Type`, the unchanged modules, and updated **Current versions**.
6. **No change:** add one line under `## Checks`: `- <YYYY-MM-DD HH:mm TZ> — <role> — source rev <r>, no change.`
7. **Flag breaking changes:** for each MAJOR bump, list the plans in `docs/ai/plans/` that cite the older version and tell the developer. Do not edit the plans.
8. **Commit:** `docs(ai-harness): refresh ERD set N` or `docs(ai-harness): ERD freshness check`. Commit only when the developer asks.
