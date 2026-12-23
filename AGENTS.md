# Jarl — Just another React library

Monorepo for a headless React component library, its official theme and its documentation website.

What Jarl aims to be: React components that are agnostic of any design, accessible and themeable. Zero
runtime dependencies, as light as possible, tree-shaking that leaves in the consumer's bundle only what
they import, modern (ESM only, React 19), styled with plain CSS for speed and with no flash of unstyled
content.

## Language

Everything committed to this repo is written in **English**: code, identifiers, tests, comments, JSDoc,
commit messages, changesets, README and docs. This applies even when the conversation happens in another
language.

## Layout

- `packages/react`: `@jarl/react`. Headless components and their hooks (`components/`), and the public
  hooks that are not components (`utilities/`). Published. The generic hooks (`hooks/`) and utils
  (`utils/`) are internal: no entry point exports them.
- `packages/theme`: `@jarl/theme`. All the styling: color tokens and component styles in plain CSS.
  Published.
- `packages/configs/`: private shared configs. `vite-config` (`createReactLibConfig` builds
  `@jarl/react`, `createLibConfig` builds `@jarl/theme`), `typescript-config`, `vitest-config`.
- `apps/website`: the documentation site (Next.js, MDX, static export to GitHub Pages).
- `apps/playground`: Storybook.

`@jarl/react` and `@jarl/theme` are released together and always share a version number.

## Commands

pnpm workspace with Turborepo. Node 22.18 or later (`.nvmrc` pins the version CI uses).

- Install: `pnpm install`
- Build the packages: `pnpm devbuild` (`pnpm build` also builds the website)
- Test: `pnpm test`, or `pnpm --filter @jarl/react test`
- Typecheck: `pnpm typecheck`
- Lint: `pnpm lint` (`biome check .`; `pnpm lint:fix` applies the fixes). Biome is the only linter and
  formatter; it skips what `.gitignore` ignores, and CI runs `biome ci .`.
- Theme contrast: `pnpm --filter @jarl/theme check:contrast`
- Published packages (publint and attw, after a build): `pnpm turbo run check:package`
- Bundle sizes and tree-shaking (after a build): `pnpm size`; limits in `.size-limit.mjs`
- Website: `pnpm docs:dev`
- Changeset: `pnpm changeset`

After any code change, run typecheck, lint and the tests for the affected package before reporting the
task as done. When the theme's colors change, run the contrast check too.

## Architecture rules

Detailed component rules, the documentation page structure and the PR checklist are in
[packages/react/CONVENTIONS.md](packages/react/CONVENTIONS.md); the contributor workflow is in
[CONTRIBUTING.md](CONTRIBUTING.md). Read it before adding or changing a
component.

### @jarl/react is headless

- No CSS, no class names tied to a visual design, no inline visual styles. The only class a component
  renders is `jarl-<name>`, the contract the theme styles.
- Components expose behavior, state, accessibility and `data-*` attributes; `@jarl/theme` styles them
  from the outside.
- No design props (`variant`, `color`, `size`...): those belong to the theme.
- ESM only. Do not add a CommonJS build.
- Keep tree-shaking intact: one module per file in the output, no side effects at import time, no
  runtime dependencies.

Pending migration: every component but `InputNumber` follows these rules. Do not copy the patterns
below; `InputNumber` moves to the model of `Input` (a field, `InputGroup` and parts):

- Its stepper is built in, and custom controls go through `renderPrefix` / `renderSuffix` functions
  instead of parts inside an `InputGroup`.
- Its `onChange` gets a `{ value, name }` object instead of the native event.
- Its stepper classes use BEM (`jarl-input-number__stepper-button`) instead of `jarl-<name>-<part>`.
- It calls the consumer's `onKeyDown` after its own, so `event.preventDefault()` cannot cancel a step.
- It takes `containerClassName` and `inputClassName` instead of a `className` per part.
- It has no axe-core or keyboard tests.

### @jarl/theme

- Plain CSS, inside the `jarl` cascade layer, tokens included, so the consumer's unlayered CSS always wins.
  The build fails on a rule outside it.
- Colors come from the tokens in `src/tokens.ts`, at two levels below the component variables: the palette (`--jarl-palette-<palette>-<shade>`)
  and the semantic colors (`--jarl-color-<role>`), which pick a palette shade per mode with `light-dark()`.
  Components read the semantic colors through their own variables (`--jarl-button-color:
  var(--jarl-color-text)`); only variants named after a color (`data-color="blue"`) read the palette. A new
  role is a new semantic color, added with its contrast pairs in `check:contrast`.
- The palette is generated, not edited by hand: `pnpm --filter @jarl/theme generate:palette` builds it
  from `blue-500` (`#3260ff`, the brand color, which never changes), giving each shade the same contrast
  against `white` in every palette. A color variant uses the same shades in every color; `check:contrast`
  fails when a shade leaves its band.
- Light and dark mode with `light-dark()`; the consumer's `color-scheme` decides.
- Every text and border color meets WCAG 2.2 AA in both modes (`check:contrast`).
- ESM only.

### Folder structure

- One folder per primitive (component, hook family, etc.). In `@jarl/react/src`, a component, which
  renders a `jarl-<name>` element, goes in `components/` (`button`, `dialog`); a public hook family that
  is not a component and has no theme class goes in `utilities/` (`floating`: `useFloating`,
  `useAnchored`). `utilities/` is public, with an entry in `exports`; `utils/` and `hooks/` are internal.
- Utils are internal and grouped in domain folders (`assert`, `css`, `dom`, `react`). No barrel files
  inside those folders; import from the concrete file. Barrels (`index.ts`) exist only at the public
  entry points listed in `exports` of `package.json`.
- In `@jarl/react`, an import that leaves the primitive's folder uses the `@/` alias for `src/`
  (`@/utils/dom/getFocusableElements`, `@/hooks/useFocusable`). Imports inside the same primitive stay
  relative (`../hooks/useButton`, `../types/Button.types`). In `hooks/` and `utils/`, an import from
  another top-level folder or another utils domain uses `@/` too. The build rewrites the alias to
  relative paths in the JavaScript and the declarations, and fails if any import in `dist` is neither
  relative nor a dependency or peer dependency, so `@/` never reaches consumers.
- Hooks receive refs only (not elements, not "element or ref").

### Conventions

- `Button` is the reference component: new components follow its API shape, prop naming, ref
  forwarding, typing, tests and documentation page. When unsure, look at `Button` first.
- Imports: Biome sorts them (external, `@jarl`, `@/`, relative; values before types in each block) and
  enforces `import type`. Two things it cannot fix, so keep them by hand: a type and a value from the
  same module go in one import (`import { type ReactNode, useState } from 'react'`), and CSS imports go
  last.
- No polymorphic `as` prop. A component renders one fixed element by default; parts that compose with
  other elements take a `render` prop (CONVENTIONS.md, rule 12). A non-native element goes through the
  hook with an explicit signal (`nativeButton: false`), and a link is an `<a>` with the theme's class.

### Dialogs

- `Dialog` and `useDialog` build on `useFloating`: a `popover="manual"` element in the top layer, on the
  shared layer stack, not the native `<dialog>` element. Do not suggest migrating to `<dialog>`.
- Nested dialogs must be supported (focus, Escape, presses outside, the inert page, scroll lock and
  stacking must work when a dialog opens another one), even though it is not a recommended UX pattern;
  the docs say so.

## Accessibility

Every interactive component must be keyboard operable and expose correct ARIA roles, states and
relationships. Follow the WAI-ARIA Authoring Practices pattern for the widget type and cover keyboard
behavior in tests (including an axe-core check, as in `Button.a11y.test.tsx`).

The axe-core unit tests run without CSS or layout, so they miss focus indicators, contrast on the page and
the top layer. Before reporting a change to a component, a hook, the theme or the website's UI as done,
run the `jarl-a11y-reviewer` agent next to `jarl-reviewer`.

## Website

- Built with `@jarl/react` and `@jarl/theme`: its own UI (tabs, copy buttons, navigation...) uses Jarl
  components and theme tokens, never one-off colors.
- Component pages follow the structure in `CONVENTIONS.md`, with `Button` as the model.
- Write plainly: no marketing adjectives, no claims the code does not back.

## Releases

Every PR that changes a published package adds a changeset (`pnpm changeset`). Its description starts
with the component it is about and a colon (`Button: ...`), which groups it on the website's Releases
page. Releases run from `main` with changesets; see [RELEASING.md](RELEASING.md).

Until the first release reaches npm, no PR adds a changeset: the first release publishes the version in
`package.json` with no changelog entries, so a changeset would only describe changes to code nobody has
installed. From then on the rule above applies.

## Working style

- For changes spanning several components or packages, propose a plan first and wait for approval before
  editing.
- Keep public API changes explicit: mention any breaking change in the summary. Renaming or removing a
  `jarl-*` class or a `data-*` attribute is breaking for both packages.
- Do not add new dependencies to `@jarl/react` or `@jarl/theme` without asking.
