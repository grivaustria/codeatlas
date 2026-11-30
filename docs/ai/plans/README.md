# Plans

Approved implementation plans, one file per story or feature, named `<feature>.md`.

Each plan starts with one line giving its status, the date and the owner (a role or handle):

```
> **Status:** In progress · **Date:** <YYYY-MM-DD> · **Owner:** <role>
```

Status is one of `Draft`, `Approved`, `In progress`, `Done`, or `On hold: <reason>`.

## Session check (AI)

At the start of every session, the AI compares the developer's prompt with the plans in this folder (`CLAUDE.md` §10, Stage 1). The SessionStart hook lists the plans that are Approved, In progress or On hold.

When a plan is likely the same or overlapping work, the AI names it and asks, for example:

> This looks related to `<feature>.md` (status: On hold, waiting for the owner). Do you want to use this plan, update it, or remove it?

When nothing matches, it says nothing.

## Rules

- Using, replacing or removing a plan is the developer's decision, never the AI's alone.
- Keep a plan current while you work on it. If the plan changes, update the file in the same change.
- When the work ships, mark the plan `Done` rather than deleting it, unless the developer decides to remove it.
- Plans hold no personal data, secrets, credentials or real names.
