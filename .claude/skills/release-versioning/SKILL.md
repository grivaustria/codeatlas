---
name: release-versioning
description: Cut, record or publish a release — semver bump, CHANGELOG.md section, a frozen version branch `<prefix>/vX.Y.Z`, and a version tag + GitHub Release carrying the changelog. Use when the developer says "release", "cut a version", "publish a release", "tag vX.Y.Z", "this commit was version X", or asks for the changelog.
---

# Release versioning

Every project keeps its versions two ways: a **frozen version branch** per release and a **`CHANGELOG.md`** at the repo root. Settings live in `scripts/harness.config.json` → `versioning`:

| Key | Meaning | Example |
|---|---|---|
| `branchPrefix` | Prefix of version branches | `release` → `release/v1.2.0` |
| `changelog` | Changelog path | `CHANGELOG.md` |
| `scheme` | Version scheme | `semver` |
| `tagPrefix` | Prefix of the release tag | `v` → tag `v1.2.0` |
| `publish` | How a release is published: `github` (tag + GitHub Release), `tag` (annotated tag only), `none` | `github` |

If `branchPrefix` is still a `<placeholder>`, ask the developer once and write it into the config.

## Rules

- A version branch `<prefix>/vX.Y.Z` points at the exact commit that was released. It is a **frozen snapshot**: never commit to it, rebase it or move it. Fixes go on a work branch and ship as a new version. Add `<prefix>/v*` to `protectedBranches` so the `guard-bash` hook blocks commits on them.
- Every release has a changelog section that names its version, date, branch and commit.
- Every release gets its own version, and it is published under that version: tag `<tagPrefix>X.Y.Z` on the release commit and, when `publish` is `github`, a GitHub Release titled `<tagPrefix>X.Y.Z` whose notes are that version's changelog section. One version is released once: never reuse or move a tag. If a tag or release with that version already exists, show it and stop.
- Every merged change adds a line under `## [Unreleased]` (the `/ship` command does this).
- Never rewrite history to make a version: branch at the existing commit.
- Creating a branch is local; pushing it is outward-facing and needs the developer's OK.

## Changelog format

[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) with semver. Newest first. Write for the people who use the project, not for the commit log: what they get, not which file moved.

```markdown
## [Unreleased]

### Added
- <what users can now do>

## [1.1.0] - YYYY-MM-DD

Branch `<prefix>/v1.1.0`, commit `<short sha>`.

### Added
### Changed
### Fixed
### Removed
```

Leave out empty headings.

## Cut a new release

1. **Find the last version:** `git branch -a --list '<prefix>/v*'` and the newest section in the changelog. If they disagree, show both and stop.
2. **List what changed:** `git log --oneline <prefix>/v<last>..<release commit>`. If there is no previous version, the whole history.
3. **Propose the bump** and wait for the developer to confirm it. Use: a breaking change → major; `feat` → minor; only `fix` / `docs` / `chore` → patch. Before 1.0.0, the developer decides.
4. **Write the section:** move the `[Unreleased]` entries into `## [X.Y.Z] - <today>`, fill gaps from step 2, and add the branch/commit line. Use `claim-verification` for any count.
5. **Bump the version file** if the project has one (`package.json` `version`, `*.csproj` `<Version>`, …).
6. **Commit** on the work branch: `chore(release): vX.Y.Z`. Run the gates first (`npm run check:all`).
7. **Branch:** `git branch <prefix>/vX.Y.Z <release commit>`. Do not switch to it.
8. **Push** only when permitted: `git push -u origin <prefix>/vX.Y.Z`, plus the work branch.
9. **Publish** (see below) once the version branch is on the remote.

## Publish a release

Run this for every version that has a version branch on the remote, including a recorded past release. Publishing is outward-facing: show the tag, target commit and notes, and wait for a yes.

1. **Check the version is free:** `git ls-remote --tags origin <tagPrefix>X.Y.Z` prints nothing, and (for `github`) `gh release view <tagPrefix>X.Y.Z` fails. Otherwise show what exists and stop.
2. **Notes:** the `## [X.Y.Z]` section of the changelog, without its heading, saved to a temporary file. If the changelog has no section for it yet, write one first (from `git log <prefix>/v<previous>..<prefix>/vX.Y.Z`, or the whole branch history for the first version) and show it.
3. **Publish:**
   - `github`: `gh release create <tagPrefix>X.Y.Z --target <prefix>/vX.Y.Z --title "<tagPrefix>X.Y.Z" --notes-file <notes>` (creates the tag on the branch tip). Add `--latest=false` when publishing a version older than the newest one already released.
   - `tag`: `git tag -a <tagPrefix>X.Y.Z <prefix>/vX.Y.Z -F <notes>` then `git push origin <tagPrefix>X.Y.Z`.
   - `none`: skip.
4. **Verify:** `git fetch --tags` and `git rev-parse <tagPrefix>X.Y.Z^{commit}` equals `git rev-parse <prefix>/vX.Y.Z`. Give the developer the release URL.

## Record a past release

When the developer names an existing commit as a version ("commit abc123 was v1.0.0"):

1. Check that the commit exists: `git show -s --format='%H %ad %s' <sha>`.
2. `git branch <prefix>/vX.Y.Z <sha>`. Do not switch to it.
3. Add the section `## [X.Y.Z] - <commit date>` to the changelog on the work branch, written from `git log <sha>` (or `<previous version>..<sha>`), with the branch/commit line.
4. Everything after `<sha>` that is not released goes under `[Unreleased]`.
5. Do not change the version file unless the developer asks: the commit already has its own.
6. When permitted, push the version branch and publish it (see "Publish a release").

## Done when

- `git rev-parse <prefix>/vX.Y.Z` prints the release commit, and the changelog section names it.
- `<prefix>/v*` is in `protectedBranches`.
- If pushed: `git ls-remote --heads origin <prefix>/vX.Y.Z` prints the same SHA.
- If published: tag `<tagPrefix>X.Y.Z` points at the same SHA, and (for `github`) the GitHub Release exists with the changelog section as its notes.
