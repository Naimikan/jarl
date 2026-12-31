# Releasing

`@jarl-ui/react` and `@jarl-ui/theme` are released together from `main` with
[changesets](https://github.com/changesets/changesets), and always share a version number. There are no
release branches: every PR targets `main`.

## How a change gets released

1. **The PR adds a changeset.** Run `pnpm changeset`, pick the bump and write the description for users,
   starting with the component (`Button: ...`), unless it is the same change in several. See
   "Versioning and changesets" in [packages/react/CONVENTIONS.md](packages/react/CONVENTIONS.md) for what
   counts as breaking.
2. **CI builds a preview.** Every PR gets installable builds from [pkg.pr.new](https://pkg.pr.new); a bot
   comments the install commands on the PR, with links that open the apps in `examples` in StackBlitz with
   those builds. Nothing is published to npm.
3. **Merging to `main` updates the release PR.** [release.yml](.github/workflows/release.yml) collects
   the pending changesets into one PR, "chore: release packages", that bumps the versions and writes the
   changelogs. Several PRs go into the same release until that PR is merged. A version with a breaking change
   needs a summary for the Releases page, in `apps/website/content/releases/<version>.md`: what it brings
   and what to look at before updating. Without it, the website's tests fail in the release PR, so
   add it in the PR of the breaking change.
4. **Merging the release PR publishes**, while publishing is turned on (step 5 of the one-time setup
   below). GitHub holds the checks of that PR, because a workflow opened it: press "Approve workflows to
   run" in it, and merge when they pass. The same workflow builds and packs both packages in one job, then publishes the tarballs to
   npm (`latest`) with provenance from another, pushes the `@jarl-ui/react@x.y.z` and `@jarl-ui/theme@x.y.z`
   tags and deploys the website. The Releases page reads the changelogs and dates each version from its
   tag. Only the publish job can get an npm token, and it runs no builds or install scripts.

The website also deploys on its own when the website or the packages change in `main`
([deploy-docs.yml](.github/workflows/deploy-docs.yml)), and can be deployed by hand from the Actions tab.

## Prereleases

For a release users should try before it is final (the 1.0, a big breaking change), use changesets'
prerelease mode on `main` instead of a branch:

```bash
pnpm changeset pre enter rc   # next releases are x.y.z-rc.0, rc.1... on the `rc` npm tag
pnpm changeset pre exit       # the next release PR makes the final version
```

Commit what `pre enter` creates in `.changeset/` (`pre.json`, and later the `pre/` folder where
Changesets keeps the changesets already released as prereleases); the workflow does the rest.

## One-time setup

These steps happen outside the repository and only once.

1. **npm scope.** The packages live in the `jarl-ui` npm organization, and whoever publishes needs write
   access to it and two-factor authentication on their npm account. The `@jarl` scope belongs to someone
   else.
2. **First publish, by hand.** Done on 2026-12-25 for both packages, as 0.1.0.

   Another package would need the same: npm can only trust a workflow for a package that already exists,
   so its first version is published from your machine. Until step 5, the workflow never publishes, so
   `main` can receive changes in the meantime.

   Build and pack what `main` has. Nothing leaves your machine yet:

   ```bash
   rm -rf /tmp/jarl-release
   git switch main && git pull --ff-only
   pnpm install --frozen-lockfile && pnpm devbuild && pnpm turbo run check:package
   pnpm --filter @jarl-ui/react --filter @jarl-ui/theme exec pnpm pack --pack-destination /tmp/jarl-release
   ```

   Rehearse it. Each command lists the files, the name and the version, and publishes nothing:

   ```bash
   npm publish /tmp/jarl-release/jarl-ui-react-0.1.0.tgz --access public --provenance=false --dry-run
   npm publish /tmp/jarl-release/jarl-ui-theme-0.1.0.tgz --access public --provenance=false --dry-run
   ```

   Publish those same files, then tag the commit they came from:

   ```bash
   npm login
   npm publish /tmp/jarl-release/jarl-ui-react-0.1.0.tgz --access public --provenance=false
   npm publish /tmp/jarl-release/jarl-ui-theme-0.1.0.tgz --access public --provenance=false
   git tag -m '@jarl-ui/react@0.1.0' '@jarl-ui/react@0.1.0'
   git tag -m '@jarl-ui/theme@0.1.0' '@jarl-ui/theme@0.1.0'
   git push origin '@jarl-ui/react@0.1.0' '@jarl-ui/theme@0.1.0'
   ```

   npm takes a few minutes to process a new package. Until then it is not found, or shows a
   `0.0.0-stage` placeholder: wait, do not publish again.

   Provenance is only generated in CI, and the `publishConfig` of both packages asks for it, so it has to
   be turned off for this one publish. Only the flag does it: `publishConfig` wins over the
   `NPM_CONFIG_PROVENANCE` variable, which is why this does not use `changeset publish`.

3. **pkg.pr.new.** Install the [pkg.pr.new GitHub App](https://github.com/apps/pkg-pr-new) on the
   repository. Without it, the "Preview packages" CI job fails.
4. **GitHub settings.**
   - Settings → Actions → General: allow GitHub Actions to create pull requests (the release PR), set
     the default workflow permissions to read, and require actions to be pinned to a full commit SHA.
   - Settings → Pages: source "GitHub Actions" ([deploy-docs.yml](.github/workflows/deploy-docs.yml)
     uploads the site and does not use a `gh-pages` branch). With another source the deploy job fails.
   - Settings → Rules: a ruleset on `main` that requires a pull request and the "Lint", "Build,
     typecheck and test" and "Audit workflows" checks, blocks force pushes and deletion, and lets
     admins bypass it only through a pull request. The release PR does not need the bypass: its checks
     run once someone approves them.
   - Settings → Advanced Security: Dependabot alerts and security updates, secret scanning and push
     protection, and private vulnerability reporting ([SECURITY.md](SECURITY.md) links to it).
5. **Trusted publisher, and turn publishing on.** Done on 2026-12-27 for both packages, with 0.1.1.

   For another package, do it with the release PR ready to merge: npm drops a new trusted publisher that
   has not published within 2 days.

   On npmjs.com, in the settings of each package (`@jarl-ui/react` and `@jarl-ui/theme`), add one: GitHub
   Actions, user `Naimikan`, repository `jarl`, workflow `release.yml`, no environment. Under "Allowed
   actions", check "Allow `npm publish`", which npm does not recommend: without it the workflow can only
   stage a version for someone to approve, and ours publishes directly. npm does not check these
   values when you save them, only when the workflow publishes.

   Then, in Settings → Secrets and variables → Actions → Variables, create `NPM_PUBLISH` with the value
   `true`, and merge the release PR. Without the variable, [release.yml](.github/workflows/release.yml)
   still opens and updates the release PR, but skips publishing. Delete the variable, or set it to
   anything else, to pause releases again.

   Once a release has gone out this way, set "Publishing access" to require two-factor authentication and
   disallow tokens. No `NPM_TOKEN` secret is needed in GitHub; do not add one (or a `NODE_AUTH_TOKEN`), as
   it would take precedence.

## When a release goes wrong

- **The workflow passed, but npm does not have the version:** wait. The two packages do not appear at the
  same time, and a version can be `latest` some minutes before its file can be downloaded (9 minutes in all
  for the theme in 0.1.1). Do not run the workflow again.
- **It failed halfway**, with one package published and the other not: publish the other one, with the
  same version. In CI, re-run the failed job, which skips what is already on npm; by hand, repeat its
  `npm publish` from step 2.
- **The published version has a bug:** fix it and release the next patch. A version number can never be
  used again on npm, not even after unpublishing it.
- **Nobody should install a version:** `npm deprecate @jarl-ui/react@x.y.z "Use x.y.w instead"`. It can
  still be installed, with a warning.
- **It has to disappear** (a secret, a wrong file): `npm unpublish @jarl-ui/react@x.y.z`, within 72 hours
  and if no other package depends on it. Removing every version of a package blocks its name for 24
  hours. Treat a leaked secret as public anyway, and revoke it.
