# self-improve.md

The lessons log: what surprised us or went wrong, and what to do differently.

**Adding:** one line, newest last: `- YYYY-MM-DD [tag]: what happened. Next time: what to do differently.` Tags: `env`, `test`, `design`, `process`, `security`.
Whoever hit it adds it in the same PR as the work. Name the file, command or count. No secrets, personal data or real names.

**Reading:** the AI reads the last 10 entries before every task (the SessionStart hook prints them). At each retro, read all new entries: are they getting more specific? Does any repeat?

**Promotion:** safety lessons (security, personal data, data loss) go into `CLAUDE.md` in the same PR. Others are promoted at the retro when they recur. Mark promoted lines `→ CLAUDE.md §n`. Never delete entries.

## Entries
- 2026-12-01 [env]: Bash heredocs sent through the agent tool turned `'\\'` into `'\'` in a C# file and later broke on quotes in JSX text. Next time: write generated source and multi-line scripts with the Write tool or a script file, not inline heredocs.
- 2026-12-01 [test]: the content seeder ordered seeds by dependency count, which only works one level deep; the real seed folder exposed it. Next time: a fixture for any ordering rule needs a chain of three where the dependent sorts first.
