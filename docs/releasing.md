# Releasing Prezzer

`prezzer` and `create-prezzer` ship together at the same version. The engine must publish first because newly generated decks depend on that release.

## Prepare

1. Update the version in each of these files. A test covers only the scaffolder's default, so go through the whole list:
   - `package.json`, `packages/engine/package.json`, and `packages/create-prezzer/package.json`
   - the scaffolder's default engine spec in `packages/create-prezzer/src/index.ts`
   - the placeholder in `.github/ISSUE_TEMPLATE/bug.yml`
   - the header of `skills/prezzer/references/api.md`
2. Run `bun install` to refresh `bun.lock`.
3. Run `bun run check` and `bun run build`.
4. Dry-run pack both packages and read the file lists.
5. Scaffold a deck in every theme against a real engine tarball, and gate each one.

```bash
bun pm pack --dry-run --cwd packages/engine
bun pm pack --dry-run --cwd packages/create-prezzer
```

`--dry-run` writes nothing, so the scaffolding smoke test needs a real pack. Point the scaffolder's `PREZZER_PACKAGE_SPEC` override at the tarball and run the local scaffolder:

```bash
bun pm pack --cwd packages/engine --destination /tmp/prezzer-pack
PREZZER_PACKAGE_SPEC=file:/tmp/prezzer-pack/prezzer-X.Y.Z.tgz \
  bun packages/create-prezzer/src/index.ts /tmp/smoke-talk
cd /tmp/smoke-talk && bun run check && bun run build
```

Repeat it with `--theme` for each of the eight themes, because every theme loads different fonts. Each build should end with `works offline` and print no warning. Open a few of the built files with the network off.

## Release notes

Generate the draft with [git-iris](https://github.com/hyperb1iss/git-iris), which reads the real commit range, or write it by hand:

```bash
git-iris release-notes --from <previous-tag> --to HEAD --raw > /tmp/notes.md
```

git-iris reads `ANTHROPIC_API_KEY` from the environment, so non-interactive shells must load it first. Fact-check the draft against `git diff <previous-tag>..HEAD` before shipping (verify breaking-change claims in particular, and sweep the style), then create the release with the notes file:

```bash
gh release create vX.Y.Z --target main --title "vX.Y.Z: <headline>" --notes-file /tmp/notes.md
```

Publishing the release triggers the Publish workflow against the tag.

## Trusted publishing

Configure an npm trusted publisher for each package with:

- organization or user: `hyperb1iss`
- repository: `prezzer`
- workflow filename: `publish.yml`

The repository uses GitHub OIDC and does not store an npm token. The caller workflow filename is the trusted identity even though the implementation lives in `shared-workflows`.

## Dry run

Run the **Publish** workflow manually. Its `dry-run` input defaults to true and executes the complete install, check, build, and `npm publish --dry-run` path for both packages.

## Publish

Create the GitHub release with the generated notes (see Release notes above). Publishing it invokes the same workflow with dry-run disabled, checks out the release tag, then publishes:

1. `packages/engine`
2. `packages/create-prezzer`

npm accepts a package a few minutes before anyone can install it, so a green workflow is not the end. Wait until both of these print `200`:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://registry.npmjs.org/prezzer/X.Y.Z
curl -s -o /dev/null -w "%{http_code}\n" https://registry.npmjs.org/create-prezzer/X.Y.Z
```

Then check both npm pages and scaffold a clean deck with `bun create prezzer`. Don't publish again while you wait: npm never accepts the same version twice.
