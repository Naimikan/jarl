# Releasing

`@jarl/react` and `@jarl/theme` are released together from `main` with
[changesets](https://github.com/changesets/changesets), and always share a version number. There are no
release branches: every PR targets `main`.

## How a change gets released

1. **The PR adds a changeset.** Run `pnpm changeset`, pick the bump and write the description for users,
   starting with the component (`Button: ...`). See "Versioning and changesets" in
   [packages/react/CONVENTIONS.md](packages/react/CONVENTIONS.md) for what counts as breaking. Until
   the first release reaches npm, skip this step: the first release publishes the version in
   `package.json` as it is.
2. **CI builds a preview.** Every PR gets installable builds from [pkg.pr.new](https://pkg.pr.new); a bot
   comments the install commands on the PR, with links that open the apps in `examples` in StackBlitz with
   those builds. Nothing is published to npm.
3. **Merging to `main` updates the release PR.** [release.yml](.github/workflows/release.yml) collects
   the pending changesets into one PR, "chore: release packages", that bumps the versions and writes the
   changelogs. Several PRs go into the same release until that PR is merged.
4. **Merging the release PR publishes**, once publishing is turned on (step 6 of the one-time setup
   below). The same workflow builds and packs both packages in one job, then publishes the tarballs to
   npm (`latest`) with provenance from another, pushes the `@jarl/react@x.y.z` and `@jarl/theme@x.y.z`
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

1. **npm scope.** The `@jarl` scope must belong to your npm user or organization.
2. **First publish, by hand.** npm can only trust a workflow for a package that already exists, so the
   first version is published from your machine. Until step 6, the workflow never publishes, so
   `main` can receive changes in the meantime.

   ```bash
   npm login
   pnpm install && pnpm devbuild
   NPM_CONFIG_PROVENANCE=false pnpm changeset publish
   git push origin --tags
   ```

   Provenance is only generated in CI, so it is turned off for this one publish; the `publishConfig`
   of both packages asks for it, and without the variable npm refuses to publish from a laptop.

3. **Trusted publisher.** On npmjs.com, in each package's settings (`@jarl/react` and `@jarl/theme`), add a
   trusted publisher: GitHub Actions, repository `Naimikan/jarl`, workflow `release.yml`, no environment.
   Then, under "Publishing access", require two-factor authentication and disallow tokens. No `NPM_TOKEN`
   secret is needed in GitHub; do not add one (or a `NODE_AUTH_TOKEN`), as it would take precedence.
4. **pkg.pr.new.** Install the [pkg.pr.new GitHub App](https://github.com/apps/pkg-pr-new) on the
   repository. Without it, the "Preview packages" CI job fails.
5. **GitHub settings.**
   - Settings → Actions → General: allow GitHub Actions to create pull requests (the release PR), set
     the default workflow permissions to read, and require actions to be pinned to a full commit SHA.
   - Settings → Pages: source "GitHub Actions" ([deploy-docs.yml](.github/workflows/deploy-docs.yml)
     uploads the site and does not use a `gh-pages` branch). With another source the deploy job fails.
   - Settings → Rules: a ruleset on `main` that requires a pull request and the "Lint", "Build,
     typecheck and test" and "Audit workflows" checks, blocks force pushes and deletion, and lets
     admins bypass it only through a pull request. The release PR is opened with the workflow's own
     token, and GitHub runs no workflows for it, so its checks never report: an admin merges it with
     that bypass.
   - Settings → Advanced Security: Dependabot alerts and security updates, secret scanning and push
     protection, and private vulnerability reporting ([SECURITY.md](SECURITY.md) links to it).
6. **Turn publishing on.** In Settings → Secrets and variables → Actions → Variables, create
   `NPM_PUBLISH` with the value `true`. Without it, [release.yml](.github/workflows/release.yml) still
   opens and updates the release PR, but skips publishing. Delete the variable, or set it to anything
   else, to pause releases again.
