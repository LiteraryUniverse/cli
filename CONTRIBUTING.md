# Contributing

Run `npm ci`, `npm run typecheck` and `npm test` here. npm installs the published SDK version pinned in package.json and package-lock.json.
Run bun test test for Bun compatibility. CLI workflows call the supported SDK
methods; keep domain and authorization rules on LU.

Add checks through command subprocesses and temporary projects. Preserve local
files, stable write IDs, deployment binding and safe error output. The packed CLI
must run in a clean consumer without either source folder. Keep dependencies
and MIT licensing in the distributable package.

The monorepo SDK contract workflow checks Node and Bun on Windows, macOS
(Intel and Apple Silicon), and Linux. It exercises packed installs and the
installed lu command from paths containing spaces, Unicode and ampersands.
On Windows, this uses npm's PowerShell shim because its batch shim does not
quote installation directories containing ampersands correctly.
Native keystore checks use temporary deployment entries and remove them during
cleanup. They require an available, unlocked OS store: set LU_TEST_NATIVE_KEYSTORE
to 1 and run node --test test/credentials-native.test.mjs or bun test on that file.

To adopt an SDK release, update the version in the CLI dependency, regenerate
package-lock.json with npm install, and run the checks above. The CLI always
tests the SDK version it ships. In the monorepo,
commit changes inside each submodule before updating the parent pointers.

## Releasing writing guidance

Before changing bundled skills or project guides, record the latest released
versions with `node scripts/record-skills.mjs v0.8.0` (substitute the actual
release tag). Commit any additions to `templates/stock.json`. The hashes
identify unchanged copies by their original package path. Retain old hashes
so authors can skip releases. Only record published tags.

If you add a title or ID substitution in a project guide, update
`originalGuide` in `src/skills.ts` so it can still recognize the rendered
template on the next upgrade. The fixtures in `test/fixtures/skills-v0.7`
are verbatim release files. Keep them unchanged.
