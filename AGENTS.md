# Jarl — Just another React library

Monorepo for a headless React component library, its official theme and its documentation website.

What Jarl aims to be: React components that are agnostic of any design, accessible (WCAG 2.2 AA, and the
keyboard, roles and states of each widget's WAI-ARIA Authoring Practices pattern) and themeable. Zero
runtime dependencies, as light as possible, tree-shaking that leaves in the consumer's bundle only what
they import (so no side effects at import time), modern (ESM only, React 19), styled with plain CSS for
speed and with no flash of unstyled content. It is a library of parts to compose, not a design system:
prefer an explicit part to a built-in default.

`Button` is the reference component: when unsure, look at it first. The rules for components, their
documentation page, versions and the checklist for a component pull request are in the file below. Some agents
load it from this line. If yours did not, read it before you change a component, a hook, the theme or a page of
the docs:

@packages/react/CONVENTIONS.md

## Language

Everything committed to this repo is written in English: code, identifiers, tests, comments, JSDoc,
commit messages, changesets, READMEs and docs, even when the conversation is in another language.

## Layout

- `packages/react`: `@jarl-ui/react`, published. `components/` has what renders a `jarl-<name>` element, and
  `utilities/` the public hook families that are not components and have no theme class (`useFloating`,
  `useAnchored`). `hooks/` and `utils/` are internal: no entry point exports them. A util goes in the
  folder of its domain (`assert`, `css`, `dom`, `react`, `types`).
- `packages/theme`: `@jarl-ui/theme`, published. All the styling, in plain CSS.
- `packages/configs/*`: private configs for Vite, TypeScript and Vitest.
- `apps/website`: the documentation site (Next.js, MDX, static export to GitHub Pages). Its tests open every
  page of the build in Chromium: no sideways scroll at 320, 375 and 1280px, axe in light and dark, and the
  focus on every Tab stop, in both directions.
- `apps/playground`: Storybook. Its stories are tests too: Chromium, light and dark, with axe.
- `examples/*`: a Vite and a Next.js app that use the packages as a consumer would. They use nothing else
  from the repository, configs included: each pull request's preview opens them in StackBlitz, with their
  `workspace:` and `catalog:` versions replaced. Quick start offers the ones of the last release to download, packed
  by the website's build: `pnpm --filter @jarl-ui/website test:examples` installs them from npm and builds them.
- `skills/jarl`: the skill that teaches Jarl to the consumer's AI agent. The build of `@jarl-ui/react` copies it into
  the package: edit it here. The website's tests compile its examples and compare its list of exports with the
  package.

## Commands

pnpm workspace with Turborepo.

- Build the packages: `pnpm devbuild` (`pnpm build` also builds the website and the examples)
- Checks: `pnpm typecheck`, `pnpm test`, `pnpm lint` (`pnpm lint:fix` applies the fixes) and
  `pnpm --filter @jarl-ui/theme check:contrast`. One package: `pnpm --filter @jarl-ui/react test`,
  and only its happy-dom tests with `--project unit`. The rest of its tests and the playground's need
  Chromium: `pnpm --filter @jarl-ui/playground exec playwright install chromium`
- The browser tests in Firefox and WebKit: `pnpm --filter @jarl-ui/react test:other-browsers`, after the same
  `playwright install` with `firefox webkit` (it lists the system packages that Linux lacks). Only CI runs
  them for you
- The website's tests: `pnpm test:website`, which builds it first. `pnpm test` leaves them out
- Published packages (publint and attw): `pnpm turbo run check:package`
- Bundle sizes and tree-shaking (after a build): `pnpm size`; limits in `.size-limit.mjs`
- Theme palette: `pnpm --filter @jarl-ui/theme generate:palette`
- Website: `pnpm docs:dev`. Storybook: `pnpm storybook`

In Claude Code, hooks lint what changed and run the typecheck, the tests and the theme's contrast check,
when you finish and before a pull request; the commit hook does the formatting. There is no need to run
them all again before reporting. With any other agent, run `pnpm lint`, `pnpm typecheck`, `pnpm test` and the
contrast check yourself. When a change touches `exports` or what a module imports, also run
`check:package` and `pnpm size`, and when a published package or the website changes, `pnpm test:website`:
only CI does it for you.

## Theme

- Everything is in the `jarl` cascade layer, tokens included, so the consumer's unlayered CSS always wins.
- Colors have two levels below a component's variables: the palette (`--jarl-palette-<palette>-<shade>`)
  and the semantic colors (`--jarl-color-<role>`), which pick a shade per mode with `light-dark()` (the
  consumer's `color-scheme` decides the mode). Components read the semantic colors through their own
  variables (`--jarl-button-color: var(--jarl-color-text)`); only variants named after a color
  (`data-color="blue"`) read the palette. A new role is a new semantic color, added with its contrast
  pairs in `check:contrast`.
- The same state looks the same in every component: its semantic colors, focus ring, border, radius and
  motion come from the components that already have it. A difference needs a reason, given in the pull request.
- The palette in `src/tokens.ts` is generated: change its seeds or contrast targets, in `scripts/`, never
  the hex values. It starts from `blue-500` (`#3260ff`, the brand color, which never changes), and each
  shade has the same contrast against `white` in every palette, so a color variant uses the same shades in
  every color.

## Dialogs

`Dialog` and `useDialog` are a `popover="manual"` element on the layer stack they share with
`useFloating`, not a native `<dialog>`: a single stack decides which layer Escape and an outside press
close, and what stays inert, when dialogs and popovers open one another. Do not suggest migrating to
`<dialog>`. Nested dialogs have to work (focus, Escape, presses outside, the inert page, scroll lock,
stacking), even though the docs advise against them.

## Website

- Its own UI (tabs, copy buttons, navigation, search) uses Jarl components and theme tokens, never one-off
  colors. A problem found there may be a library problem.
- Write plainly: no marketing adjectives, and no claim the code and the tests do not back.

## Working style

- Wait for approval only when the public API changes, for a new component or hook, and for visual
  decisions. For an API, show the code a consumer would write before the plan. For a visual change, show two
  or three mockups on a separate page, outside the repo. Fixes, tests, docs and tooling go straight to a
  pull request that lists what the change had to meet.
- When in doubt, take the option that is easiest to undo and note it in the pull request. Stop to ask only
  if it affects the public API.
- Before the pull request, run `jarl-reviewer` once, and `jarl-a11y-reviewer` next to it when a component,
  a hook, the theme or the website's UI changes: the axe-core unit tests run without CSS or layout, and the
  story tests only see the states a story shows, so focus indicators and states without a story go
  unnoticed. Check each finding against the code, fix the real ones, and list in the pull request the ones
  you discard and why.
- The `jarl-*` agents are in `.claude/agents`, and the steps to check a change in a browser in
  `.claude/skills/verify/SKILL.md`. If your tool does not load them, read the file you need and follow it yourself.
- Run `jarl-browser-tester` in parallel with the reviewers when a component, an interactive hook or the
  theme's component styles change. It is optional: no hook asks for it.
- Before designing a new component or public hook, ask the user for their ideas, then run `jarl-researcher`
  once. It reports the evidence and the options; the main session designs the API and shows it to the user,
  who approves it.
- Before showing the user the API of a new component or public hook, or a breaking change to one, run
  `jarl-challenger` once, with the consumer's code, the user's ideas and what they have already decided. Check
  its findings, fix the real ones, and show the API with the strongest objection that is left.
- For a new component with styles, a visual change of the theme or a page or section of the website, run
  `jarl-designer` twice: for a brief before the mockups, and for a critique of them before the user sees
  them. It recommends and the user decides. Small visual fixes do not need it.
- The main session writes the code. Subagents research, advise on design, review and test, with the model and
  effort of their own file: do not pass another model when calling them.
- A bug fix starts with a test that fails because of the bug, in the simplest kind of test that can see it.
  The happy-dom tests see no CSS, layout, top layer or real touch. The story tests run in Chromium and see
  the first three, but their `userEvent` simulates the keyboard and the pointer. The browser tests of
  `@jarl-ui/react` (`<Name>.browser.test.tsx`) send real Tab, mouse and touch, with no theme unless the test
  renders its styles (`inject('themeStyles')`, as in Tooltip); what has none yet is checked by hand, hover
  included. When no test in the repo can see the bug, the pull request says so and how the fix was checked.
  A reviewer's finding that a test can catch gets one too.
- Before fixing a bug, look for the same mistake in the rest of the library, and fix every case in one pull
  request, which says where you looked. When a shared test can cover them all, as `props-contract.test.tsx`
  does for the attributes a consumer passes, extend it instead of adding a test per component.
- A bug that an audit, a review or a user finds is also a hole in the checks. Find out why no check saw it,
  close that hole in the same pull request (a shared test, a lint rule, a type), and say there which one it
  was. A new rule in CONVENTIONS.md comes with the shared test that checks it, or says that it is checked by
  hand. "Shared tests" there lists the ones that exist.
- Before writing a component or changing how one looks or behaves, list the states it can be in, from "States
  to cover" in CONVENTIONS.md. The list goes in the pull request.
- Call out breaking changes: a `jarl-*` class or a `data-*` attribute is public API too.
- Ask before adding a dependency to `@jarl-ui/react` or `@jarl-ui/theme`.
- A comment gives a reason the code cannot show: a browser quirk, a workaround, a WCAG target. No comments
  that repeat the code, and no header blocks in CSS. Public JSDoc is short: what it does and one example.
- Biome sorts the imports, except for two things: a type and a value from the same module go in one import
  (`import { type ReactNode, useState } from 'react'`), and CSS imports go last.
