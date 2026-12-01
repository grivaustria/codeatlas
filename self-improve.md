# self-improve.md

The lessons log: what surprised us or went wrong, and what to do differently.

**Adding:** one line, newest last: `- YYYY-MM-DD [tag]: what happened. Next time: what to do differently.` Tags: `env`, `test`, `design`, `process`, `security`.
Whoever hit it adds it in the same PR as the work. Name the file, command or count. No secrets, personal data or real names.

**Reading:** the AI reads the last 10 entries before every task (the SessionStart hook prints them). At each retro, read all new entries: are they getting more specific? Does any repeat?

**Promotion:** safety lessons (security, personal data, data loss) go into `CLAUDE.md` in the same PR. Others are promoted at the retro when they recur. Mark promoted lines `→ CLAUDE.md §n`. Never delete entries.

## Entries
- 2026-12-01 [env]: the owner's API running in Visual Studio locks `backend/**/bin`, so `dotnet build`, `dotnet test` and `dotnet ef` in the repo fail with MSB3027 (file locked). Next time: run backend gates in a mirror copy of `backend/` and `seed/` (robocopy without bin/obj; `--urls` on another port for smoke runs) instead of stopping the owner's process; `--artifacts-path` alone breaks `SeedTests`, which looks for the repository root.
- 2026-12-01 [env]: the `http-sqlite` profile creates its database with `EnsureCreated`, which never upgrades an existing file; Phase 6's new column would fail on the owner's existing `dev-app.db`. Next time: every phase with a migration tells the owner to delete `App_Data/dev-*.db` (now in `foundation-aspnet.md`).
- 2026-12-01 [env]: on a machine without Docker or Postgres, `dotnet run` failed at startup ("Failed to connect to 127.0.0.1:5432") and Swagger never came up; every AI test run had overridden the provider to SQLite, so it went unnoticed. Fixed with the `http-sqlite` launch profile. Next time: try the developer's plain run command (`dotnet run`, `npm run dev`) once per phase, not only the test overrides.
- 2026-12-01 [test]: `PreviewTests.Defaults_are_seeded_per_template` asserted the exact package list, but the test class shares one database with a test that adds a package; it passed on Windows and failed on Linux CI, where xUnit ran the tests in another order. Next time: in a shared-database fixture, assert that seeded rows are present (subset) and give rows that tests add unique names.
- 2026-12-01 [bug]: adding `Properties` to the version snapshot also needed `toSnapshotBody` (`src/utils/version-input.ts`), which copies a version for the next save; without it, any content save would have silently dropped the properties. Next time: when a snapshot record gains a field, grep every client builder of that body (`toSnapshotBody`, form mappers) in the same commit and add a round-trip test.
- 2026-12-01 [env]: with `core.autocrlf=true`, Prettier writes LF and `git status` lists files as modified although `git diff --ignore-cr-at-eol` is empty. Next time: stage only files with a real diff (`git diff --ignore-cr-at-eol --name-only` plus new files) instead of `git add -A`.
- 2026-12-01 [env]: Bash heredocs sent through the agent tool turned `'\\'` into `'\'` in a C# file and later broke on quotes in JSX text. Next time: write generated source and multi-line scripts with the Write tool or a script file, not inline heredocs.
- 2026-12-01 [test]: the content seeder ordered seeds by dependency count, which only works one level deep; the real seed folder exposed it. Next time: a fixture for any ordering rule needs a chain of three where the dependent sorts first.
- 2026-12-01 [process]: commit 2e3d25e went in while `npm run ci:check` failed, because the commit was chained with `;` after the gates in one command. Next time: run the gates and the commit as separate steps, or chain the commit with `&&` after every gate.
- 2026-12-01 [test]: a preview panel passed new callback functions to its frame on every render; a test frame that reported from an effect keyed on them looped forever and hung vitest. Next time: callbacks handed to child components that may report from effects must be stable (`useCallback` over a ref), and long test runs get a `timeout`.
- 2026-12-01 [env]: the production build ran out of memory on CI (2 GB default heap) while bundling Monaco's TypeScript worker, but passed locally. Next time: reproduce CI memory limits locally with `NODE_OPTIONS=--max-old-space-size=2048` before pushing heavy dependencies.
