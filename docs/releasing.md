# Releasing

For maintainers. The version is set in `package.json` and `package-lock.json`, `.claude-plugin/plugin.json`, `.cursor-plugin/plugin.json`, `docs/ci.md`, `docs/install.md` and `cli/test/main.test.ts`; bump them together (`grep -rn <old version>` finds any that are missed), run `npm run build:forms`, then the full test suite.

## npm takes minutes to make a version available

After `npm publish` succeeds, npm may report the version as being processed. For several minutes `npm view leanprompt versions` does not list it and `npx leanprompt@<version>` fails. Publishing the same version again in that window fails with `E409` and a message that the version was previously staged; `npm stage list` can show nothing.

This is not a stuck upload. Wait about ten minutes and check `npm view leanprompt@<version> version` again. Do not bump the version to get past it: 0.1.0-dev.17 was released with the same content as 0.1.0-dev.16 because of this ([CHANGELOG.md](CHANGELOG.md)).

## The plugin directory

The directory follows `main` and has a size limit for the plugin folder; see [registries.md](registries.md#anthropics-plugin-directory-claudeai). Pushing a new version closes an open appeal there.
