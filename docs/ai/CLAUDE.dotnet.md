<!-- .NET pack: paste the sections you need into CLAUDE.md (§3–§8), fill the <placeholders>, delete the rest. -->

### .NET coding standards (CLAUDE.md §3)
- **SDK:** pinned in `global.json` (`<version>`). Never change it or package versions inside a feature change.
- **Format:** `dotnet format` with the repo's `.editorconfig`. Run it on files you change.
- **Nullable reference types:** <enabled>; no new `!` suppressions without a reason comment.
- **Async:** `async` all the way; no `.Result` / `.Wait()`; pass `CancellationToken` through.
- **Errors:** domain errors as typed results or `RpcException`/`ProblemDetails` with safe messages; never `ex.Message` to clients.
- **Logging:** structured logging; never log request/response bodies, DTOs, tokens or personal data.

### .NET architecture patterns (CLAUDE.md §4)
- **Gateways are thin:** controllers authorize, map and call the service; business rules live in `<service project>`.
- **Every controller** has class-level `[Authorize]`; `[AllowAnonymous]` only with a justification note.
- **Identity** comes from the token (`User` claims), never from the body or query.
- **Lists** page, filter and sort in the database (`AsNoTracking()`, `Skip/Take`, capped page size).
- **Contracts** (proto/OpenAPI) change additively; removed proto fields are `reserved`; never renumber. Use `proto-first-endpoint` for a new capability.
- **Migrations:** additive only, never edit an applied one, never hand-edit the snapshot. Use `ef-migration-guard`.

### .NET do-not-touch (CLAUDE.md §6)
| Area | Why |
|---|---|
| `global.json`, `Directory.Packages.props` | Shared toolchain and versions |
| Applied migrations, `<Context>ModelSnapshot.cs` | Shared history |
| `<frozen migrations or helpers>` | <reason / decision D-xx> |

### .NET run and test (CLAUDE.md §7)
```
dotnet restore
dotnet build <Solution>.sln
dotnet test <Project.Tests> --filter "FullyQualifiedName~<Name>"   # one test
powershell -ExecutionPolicy Bypass -File scripts/check-all.ps1      # all gates vs baseline
```

### .NET gates (CLAUDE.md §8)
| Gate | Command | Baseline | Blocks merge? |
|---|---|---|---|
| Build | `dotnet build <Solution>.sln` | 0 errors (N warnings, reported) | |
| Tests | `dotnet test` per project | N tests, 0 failing | |
| Vulnerable packages | `dotnet list package --vulnerable --include-transitive` | N known | only when dependency files changed |
