# Contributing to Jarl

Thanks for helping. Jarl is in early development, so the API still changes between minor versions; for
anything larger than a fix, open an issue first so we can agree on the approach before you write the code.

## What Jarl is

Two packages, released together with the same version number:

- [`@jarl-ui/react`](packages/react): headless, accessible React components and hooks. No styles, no design
  props, ES modules only and no runtime dependencies.
- [`@jarl-ui/theme`](packages/theme): the official theme, in plain CSS. It styles the `jarl-*` classes and
  `data-*` attributes the components render.

The repository also holds the documentation website (`apps/website`), a Storybook playground
(`apps/playground`) and two small apps that use both packages, with Vite and with Next.js (`examples`).

## Setting up

You need Node 22.18 or later (`.nvmrc` has the version CI uses) and pnpm, which Corepack installs for you at the
version the repository pins.

```bash
corepack enable
pnpm install
pnpm devbuild                              # build the packages
pnpm --filter @jarl-ui/playground exec playwright install chromium   # the browser of the tests
```

To work on something:

```bash
pnpm docs:dev                                 # the website, with the docs pages
pnpm --filter @jarl-ui/playground storybook   # Storybook
pnpm --filter @jarl-ui/react exec vitest      # the tests of @jarl-ui/react, in watch mode
pnpm test:website                             # builds the website and tests every page in Chromium
pnpm --filter @jarl-ui/example-vite dev       # an example (or `example-next`), after `pnpm devbuild`
```

## Making a change

1. **Read the conventions.** [packages/react/CONVENTIONS.md](packages/react/CONVENTIONS.md) has the rules
   for components, the structure of their documentation page and a checklist. `Button` is the reference
   implementation: when in doubt, do what it does.
2. **Keep it accessible.** Interactive components follow the
   [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) pattern for their widget, are
   keyboard operable and have tests for it, including an axe-core check.
3. **Start a bug fix with a failing test.** The unit tests of `@jarl-ui/react` run without CSS or layout, and fail when
   something calls `console.error`, as React does for an update outside `act()`; its
   browser tests (`*.browser.test.tsx`) run in Chromium with real keys, mouse and touch, the
   story tests (`apps/playground`) run in Chromium with the theme, and the website's tests open every page
   of its build. If no test in the repo can see the bug, say in the pull request how you checked the fix.
4. **Update the docs** in `apps/website/content/docs` when behavior or API changes.
5. **Add a changeset** if you changed `@jarl-ui/react` or `@jarl-ui/theme` (not needed until the first
   release reaches npm):

   ```bash
   pnpm changeset
   ```

   Start the description with the component it is about (`Button: ...`). Changes to the website, the
   playground, the examples or the tooling do not need one. [RELEASING.md](RELEASING.md) explains what happens after
   the merge.

Everything in the repository is written in English: code, comments, tests, commits and docs.

## Before opening a pull request

```bash
pnpm typecheck
pnpm test
pnpm lint                                     # Biome, lint and formatting; `pnpm lint:fix` fixes what it can
pnpm --filter @jarl-ui/theme check:contrast   # if you changed theme colors
pnpm devbuild && pnpm size                    # if you changed what a package exports or imports
```

The palette in `packages/theme/src/tokens.ts` is generated: change the seeds or the contrast targets in
`packages/theme/scripts/` and run `pnpm --filter @jarl-ui/theme generate:palette`, never the hex values by
hand. `blue-500` (`#3260ff`) is the brand color and stays as it is.

CI runs Biome, the build, the typecheck, the tests, the theme's contrast check, the published packages
check ([publint](https://publint.dev) and [attw](https://arethetypeswrong.github.io)) and the bundle
sizes on every pull request, audits the workflows in
`.github/workflows` with [zizmor](https://docs.zizmor.sh), and publishes a preview of both packages you
can install to try the change, or open in StackBlitz with the apps in `examples`. Biome errors and
unformatted files fail the check; warnings do not, but do not add new ones.

Some changes are breaking even when they look small: removing or renaming a prop, a `jarl-*` class or a
`data-*` attribute breaks code that uses `@jarl-ui/react` and styles written for `@jarl-ui/theme`. Say so in
the pull request.

## Pull requests

- Target `main`. There are no release branches.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`,
  `docs:`, `refactor:`, `chore:`...).
- Keep each pull request to one change. A new component, a fix and a refactor are three pull requests.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
