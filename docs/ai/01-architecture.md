# Architecture

> Measured on `<branch>` @ <short-sha>, <YYYY-MM-DD>. Owner: <role>. Update when: routing, the API client, auth handling, env vars or the folder layout changes.

## 1. Stack
<Table: layer, library, version, where it is configured (`path:line`).>

## 2. Folder map
```
<top-level folders, one line each on what lives there>
```

## 3. Routing
<How routes are declared, the one place to add one, how labels map to URLs, legacy redirects.>

## 4. API client and module pattern
<The shared client (`path`), interceptors, error handling, the per-resource module files, cache keys and invalidation.>

## 5. Auth
<Where tokens live, refresh, session-expiry handling. Client checks are convenience only; what the server enforces.>

## 6. Env vars

| Name | Used in | Purpose | Public (client-bundled)? |
|---|---|---|---|
| `<NAME>` | `path:line` | <what for> | yes / no |

## 7. Dev server and proxy
<Ports, proxy targets, how to run against a local or shared backend.>

## 8. Template slice
<One feature traced end to end (route → screen → API module → endpoint → service → table), with `path:line` at each hop, and the parts NOT to copy.>
