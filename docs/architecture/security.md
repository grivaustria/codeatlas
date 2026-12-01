# CodeAtlas — security architecture

The platform stores and runs code, so the core rule is **stored code is untrusted data** (NFR-SEC-01, D-06): the API never compiles, evaluates or executes it; it is rendered as text; it runs only in a sandbox with no access to the app, its token or the network beyond what the sandbox allows.

## 1. Threats and controls

| Threat | Control | Phase |
|---|---|---|
| Account takeover | Single owner account; passwords hashed (ASP.NET Identity hasher), ≥ 12 chars; login rate limited per IP (10/min); identical timing for unknown users; JWT HS256, 15 min access token in memory; refresh token 7 days, SHA-256-hashed at rest, rotated on every use, replay revokes the family; refresh token in sessionStorage (tab-scoped) | 1 |
| Unauthorized writes | `[Authorize]` on the base controller; anonymous only where approved (health, auth, reference reads, Public assets); the server filters Public data for anonymous viewers regardless of query flags | 1 |
| Data exposure | Anonymous responses omit audit info and private assets; archived rows hidden from anonymous viewers | 1 |
| XSS via stored code/docs | Code rendered as React text tokens (prism-react-renderer) or edited in Monaco, which renders text into its own DOM and never evaluates it; Monaco and its workers load from the app's own origin, never a CDN (D-18); Markdown via react-markdown with raw HTML skipped, rehype-sanitize (GitHub schema), unsafe URLs removed, links `rel="noopener noreferrer nofollow"`; no `dangerouslySetInnerHTML` anywhere (D-15; tests in `src/test/components/shared/markdown-view.test.tsx`) | 2 |
| Preview escapes to the app | Previews run in a **separate origin**: Sandpack's bundler frame, or an `<iframe sandbox="allow-scripts">` **without** `allow-same-origin`, `allow-top-navigation`, `allow-popups-to-escape-sandbox`; `srcdoc`/blob content only; communication by `postMessage` with origin and message-shape checks; no token ever posted into a frame; strict CSP on the app (`frame-src` limited to the preview origin) | 4 |
| Malicious npm dependencies in previews | Dependencies limited to an allow-list per template (owner-editable), resolved by the bundler inside the sandbox only | 4 |
| Server-side code execution | Never in the API process. Worker service + one container per job: `--network none`, read-only root, tmpfs work dir, non-root user, `--pids-limit`, `--memory`, `--cpus`, wall-clock timeout, output capped at 1 MB, container removed after; the API only enqueues | 7 |
| Malicious uploads | Size limit, extension + MIME + magic-byte match (`FileRules`); ZIP: entry count, total uncompressed size (zip-bomb), path traversal (`..`, absolute, drive letters), allowed extensions, no symlinks; stored names generated server-side; nothing extracted to disk outside a temp dir | 7 |
| Path traversal in workspace files | `AssetPath` normalises and validates every path (relative, no `.`/`..`/empty segments, no drive letters, allowed characters, at most 260, unique ignoring case) before save; paths are never used on disk (Phase 2: asset versions; Phase 3: workspaces, plus a path may not be both a file and a folder) | 2–3 |
| Bulky content in the audit log | File content, Markdown, example code and JSON are redacted (`***`) in `logs.AuditLog`; `SizeBytes` and `Sha256` stay | 2 |
| View-count inflation | `POST /assets/{uid}/view` is rate limited per IP (`Session` policy) and visitors can only count active Public assets; counts are informational (D-12) | 2 |
| Private data through tags, dependencies or search | Visitors only get tags used by Public assets, no dependencies on assets they cannot read, and Public search hits only (D-16, tested) | 2 |
| Injection | EF Core parameterised queries only; sorting only through `SortMap` whitelists; no raw SQL from input | 1 |
| Secrets leakage | Secrets in user-secrets / environment only; `.env*` git-ignored and blocked from the AI; no secrets in `VITE_*`; no `ex.Message` to clients (request id instead); audit log redacts hashes | 1 |
| Work/employer code leakage | Private denylist outside the repo; `npm run check:leaks` in precommit and the `leak-guard` workflow (`LEAK_TERMS` secret) | 1 |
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
