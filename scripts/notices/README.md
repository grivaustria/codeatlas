# Licence texts for packages that ship none

Read by `scripts/check-licenses.mjs --notices` (`legal.notices.overrides`) when a package in the front-end bundle
contains no licence file. One file per package: `<name>.txt`, with `/` in scoped names written as `__`.

Each file starts with where its text came from. Upstream texts are verbatim; where a package published no
copyright line, the file says so and names the author from the package's own package.json. These notices name
copyright holders because attribution is what the licences require (an intended exception to the "no real
names" rule). When a package starts shipping its own licence file, delete its override here.

