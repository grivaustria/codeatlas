---
description: Cut, record or publish a release — semver bump, CHANGELOG.md section, frozen version branch, version tag + GitHub Release
argument-hint: [X.Y.Z] [commit]
---

Use the `release-versioning` skill. Arguments: `$ARGUMENTS` (an optional version and an optional commit; with a commit, record that commit as the version; with only a version whose branch `<prefix>/vX.Y.Z` already exists, publish it).

1. Show the last version, the commits since it and the proposed bump. Wait for confirmation.
2. Show the changelog section as a diff before writing it.
3. Commit (`chore(release): vX.Y.Z`) after the gates pass, then create the version branch without switching to it.
4. Push the version branch and the work branch only after an explicit yes.
5. Publish the version (`versioning.publish`): tag `<tagPrefix>X.Y.Z` and, on GitHub, a release whose notes are the changelog section. Show tag, target and notes first; publish only after an explicit yes. Stop if that version is already tagged or released.
