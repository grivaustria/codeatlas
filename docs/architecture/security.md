# CodeAtlas — security architecture

The platform stores and runs code, so the core rule is **stored code is untrusted data** (NFR-SEC-01, D-06): the API never compiles, evaluates or executes it; it is rendered as text; it runs only in a sandbox with no access to the app, its token or the network beyond what the sandbox allows.

## 1. Threats and controls

| Threat | Control | Phase |
|---|---|---|
| Account takeover | Single owner account; passwords hashed (ASP.NET Identity hasher), ≥ 12 chars; login rate limited per IP (10/min); identical timing for unknown users; JWT HS256, 15 min access token in memory; refresh token 7 days, SHA-256-hashed at rest, rotated on every use, replay revokes the family; refresh token in sessionStorage (tab-scoped) | 1 |
| Unauthorized writes | `[Authorize]` on the base controller; anonymous only where approved (health, auth, reference reads, Public assets); the server filters Public data for anonymous viewers regardless of query flags | 1 |
| Data exposure | Anonymous responses omit audit info and private assets; archived rows hidden from anonymous viewers | 1 |
| XSS via stored code/docs | Code rendered as React text tokens (prism-react-renderer) or edited in Monaco, which renders text into its own DOM and never evaluates it; Monaco and its workers load from the app's own origin, never a CDN (D-18); Markdown via react-markdown with raw HTML skipped, rehype-sanitize (GitHub schema), unsafe URLs removed, links `rel="noopener noreferrer nofollow"`; no `dangerouslySetInnerHTML` anywhere (D-15; tests in `src/test/components/shared/markdown-view.test.tsx`) | 2 |
| Preview escapes to the app | **Built (Phase 4):** every preview (React, TypeScript console and HTML/CSS/JS) runs in Sandpack's frame on the bundler's **separate origin** (hosted by default, `VITE_SANDPACK_BUNDLER_URL` for self-hosting); a bundler URL on the app's own origin, or plain http off localhost, is refused (D-25, D-26). There is no in-app `srcdoc` frame. The frame receives only the asset's files and one generated entry; the app never posts tokens or app data into it and has no `postMessage` handler of its own (D-30). Production builds carry a CSP meta: `script-src 'self'` plus the theme-script hash, `frame-src` limited to the bundler origins, `connect-src 'self'` (plus the API origin), `object-src 'none'` (D-29). Tested by configuration (`preview-files.test.ts`, `csp.test.ts`); the real cross-origin escape test is a Phase 8 Playwright test. Residual risk R-05: preview code goes to CodeSandbox's origin | 4 |
| Malicious npm dependencies in previews | **Built (Phase 4):** `PreviewDependency` allow-list per template, owner-editable in Settings (D-28); a preview gets only the imported packages on its template's active list; other imports are reported as problems and never given to the bundler; packages are fetched by the bundler inside its sandbox, never by the app or the API | 4 |
| Server-side code execution | Built (Phase 7b, D-47…D-49, D-52): never in the API process; owner-only runs, 3 active per user. The worker starts one `--rm` container per job: `--network none`, `--read-only` with tmpfs `/work` and `/tmp`, user 10001, `--cap-drop ALL`, `no-new-privileges`, `--pids-limit`, `--memory` = `--memory-swap`, `--cpus`, `nofile` 256, no mounts; files go in as a tar on stdin; the shell script is fixed (the entry path is `$1`); wall-clock timeout and Cancel remove the container; stdout/stderr capped at 1 MB each. The worker needs the Docker socket (root-equivalent): run it on a dedicated host (D-52). Tests: `DockerRunnerTests` (flags, tar, caps), `ContainerRunnerTests` in CI (C# runs; timeout, network, memory, fork bomb, output cap, read-only root, cancel), `ExecutionTests` (queue, limits, visitors) | 7 |
| Malicious uploads | Built (Phase 7a, D-45): import endpoints only raise the body limit to 10 MB and answer 413 before binding (`UploadLimitAttribute`); `ArchiveReader` reads ZIPs in memory only: ≤ 500 entries, ≤ 20 MB inflated (counted while reading), ratio ≤ 100 (declared and measured), and rejects `..`, absolute or drive paths, backslashes, symlinks and nested archives; `SourceFileRules` keeps known source/text extensions with strict UTF-8 and no NUL bytes; every file then passes the `VersionSnapshot` rules; nothing is written to disk; tests: `ArchiveReaderTests`, `ImportTests` | 7 |
| Path traversal in workspace files | `AssetPath` normalises and validates every path (relative, no `.`/`..`/empty segments, no drive letters, allowed characters, at most 260, unique ignoring case) before save; paths are never used on disk (Phase 2: asset versions; Phase 3: workspaces, plus a path may not be both a file and a folder) | 2–3 |
| Bulky content in the audit log | File content, Markdown, example code and JSON are redacted (`***`) in `logs.AuditLog`; `SizeBytes` and `Sha256` stay | 2 |
| Personal data kept too long | **Built (legal Phase 4, D-55):** `RetentionService` runs daily in the API (`RetentionHostedService`, not the worker): clears `DeviceName`/`IPAddress` on every audited table for rows last changed over `Retention:Days` (30) ago, deletes older `logs.AuditLog` rows and refresh tokens expired over 30 days; bulk statements, so the purge writes no audit rows and leaves `UpdatedAt` alone. Tests: `RetentionTests`. The host's console/access logs are outside the app: set their retention at deploy (Q-02) | 4 (legal) |
| View-count inflation | `POST /assets/{uid}/view` is rate limited per IP (`Session` policy) and visitors can only count active Public assets; counts are informational (D-12) | 2 |
| Private data through tags, dependencies or search | Visitors only get tags used by Public assets, no dependencies on assets they cannot read, and Public search hits only (D-16, tested) | 2 |
| Injection | EF Core parameterised queries only; sorting only through `SortMap` whitelists; no raw SQL from input | 1 |
| Secrets leakage | Secrets in user-secrets / environment only; `.env*` git-ignored and blocked from the AI; no secrets in `VITE_*`; no `ex.Message` to clients (request id instead); audit log redacts hashes | 1 |
| Work/employer code leakage | Private denylist outside the repo; `npm run check:leaks` in precommit and the `leaks` job in the `frontend.yml` workflow (`LEAK_TERMS` secret) | 1 |
| Spoofed audit IPs | Forwarded headers trusted only from configured proxies | 1 |
| Clickjacking / sniffing | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`; HSTS outside development | 1 |
| Abuse / DoS of auth | Fixed-window rate limits on auth endpoints; request body limit 1 MB (raised only per upload endpoint) | 1 |

## 2. Secrets

| Secret | Where |
|---|---|
| `Jwt:SigningKey` (≥ 32 chars) | user-secrets locally (Development generates a per-run key if unset); env var `Jwt__SigningKey` in hosting |
| `Owner:Password` | user-secrets locally (else a dev password is printed once); env var in hosting, first `migrate` only |
| DB connection | `appsettings.Development.json` holds the local compose credentials only; hosting uses `ConnectionStrings__App` / `DATABASE_URL` |
| `LEAK_TERMS` | GitHub secret; locally `LEAK_TERMS_FILE` outside every repo |

## 3. Verification

Integration tests cover 401 on every owner endpoint, anonymous visibility filtering, refresh rotation/replay, rate limits, envelope-only errors and audit redaction. Phase 4 adds frame-isolation tests (no `allow-same-origin`, message origin checks); Phase 7 adds worker-limit tests (network blocked, timeout enforced). Phase 8 is a full security review.
