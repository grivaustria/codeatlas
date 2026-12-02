# npm packages from assets

> **Status:** First cut built (Phase 7c) · **Date:** 2026-12-02 · **Owner:** repo owner · Requirement: FR-IO-03 · Decision: D-50

## Goal

Take a React or TypeScript asset out of the library and into another project as an ordinary npm dependency, without copy-paste. The first cut produces a package you install from a file (`npm install ./codeatlas-format-bytes-1.2.0.tgz`). Publishing to a registry is out of scope for v1 (SRS §1).

## What the first cut builds

`GET /api/assets/{uid}/versions/{version}/npm-package` returns a gzipped tarball in the layout `npm pack` produces. It has the same visibility as reading the version: visitors get Public assets only.

| Part | Content |
|---|---|
| `package/package.json` | `name` `@codeatlas/<slug>`, `version` = the asset version, `description` = the summary, `license` = the asset licence's SPDX id or `UNLICENSED` (legal Phase 3b), `"private": true`, `"type": "module"`, `main` / `types` / `exports["."]` → the entry file, `files`, `peerDependencies`, `dependencies`, `keywords` from the tags |
| `package/<path>` | the version's source files as stored, except the preview entry (`preview.tsx`) and tests (`*.test.*`, `*.spec.*`) |
| `package/README.md` | name, summary, every documentation section, and a note on how the package was made |
| `package/LICENSE` | the asset's licence notice (legal Phase 3b): MIT with the copyright line filled in; Apache-2.0 / GPL with a notice header and the verbatim SPDX text; all rights reserved (or no licence confirmed) as a "no licence is granted" notice. Built by `LicenseTexts` |

### Rules

- **Eligible assets:** type `component`, `hook` or `helper`, technology `react` or `typescript`, and at least one `.ts` / `.tsx` file left after the exclusions. Anything else is a 400 that says why.
- **Entry file:** `index.ts` / `index.tsx` at the root or in `src/`. Without one, the single remaining `.ts` / `.tsx` file is the entry. With several files and no index, it's a 400 ("add an index.ts that exports the public API").
- **Versioning:** the package version is the asset version, so every library version maps to exactly one package version. Asset versions are immutable (D-13), so a package version never changes contents either.
- **Dependencies:** the asset's npm dependencies are copied with their ranges. `react` and `react-dom` always become **peer** dependencies (`>=18`), so the consumer's single React copy is used. Dependencies on other assets aren't packaged: the README lists them, because there is no registry to resolve `@codeatlas/<slug>` from.
- **Never published by accident:** `"private": true` makes `npm publish` refuse the package.
- **Deterministic:** entries are sorted, timestamps are fixed and modes are `0644`. The same version yields the same bytes, so a checksum identifies the package.

### Why the source isn't compiled

The API never compiles or runs stored code (D-06), so the first cut ships TypeScript source. `types` points at the `.ts` / `.tsx` entry. That works when the consumer's bundler compiles TypeScript from dependencies:

- **Vite:** yes for dependencies it pre-bundles, and in dev.
- **Next.js:** add the package to `transpilePackages`.
- **Webpack with `ts-loader` / `babel-loader`:** only if `node_modules/@codeatlas` is included in the rule.

The README states this.

## Next step (designed, not built): a compiled build in the worker

A compiled package (`dist/*.js` + `dist/*.d.ts`) needs `tsc` to run, so it belongs in the execution worker (D-47, D-48), never the API:

1. A new runtime `node-build`: image `node:22-slim`, a fixed script that runs `tsc` with a generated `tsconfig.json` (`declaration`, `jsx: react-jsx`, `module: ESNext`, `outDir: dist`). It runs with the usual isolation, without network. That means the TypeScript compiler must be in the image, because nothing can be installed at run time.
2. The job's result also carries the built files. They're stored as a new `ExecutionArtifact` row (a later migration), capped in size like the output.
3. `GET …/npm-package?build=compiled` queues the build, the client polls the run as for Run, and the tarball then points `main` / `types` / `exports` at `dist/`.

Publishing later means a registry token kept outside the browser (a server-side secret). A publish action audits who published what, and every published version must match an immutable asset version.

## Out of scope

- Registry publishing.
- Bundling CSS imports into one stylesheet.
- Packaging asset-to-asset dependency chains.
- Packages for C#, Python or SQL assets: NuGet or PyPI would follow the same pattern.
