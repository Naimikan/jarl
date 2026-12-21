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

- `packages/react`: `@jarl/react`. Headless components and their hooks. Published. The generic hooks
  (`hooks/`) and utils (`utils/`) are internal: no entry point exports them.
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

Pending migration: only `Button` and `Checkbox` follow these rules today. Do not copy the patterns below; each
component moves to the `Button` model:

- `Input` (`BaseInput`, `InputNumberSuffix`), `Modal` and `AnchoredElement` import their own CSS. Their styles move to `@jarl/theme`.
- `Modal.Title` has an `as` prop, so it has its own generic `TitleComponent` type instead of `JarlComponent`.
- `Modal` exposes its parts as static properties (`Modal.Backdrop`...) instead of named exports. `AnchoredElement`
  has static `Positions` and `TriggerEvents`. Both declare them in a local `ModalComponent` /
  `AnchoredElementComponent` type, and `biome.json` turns off `useNamingConvention` in those two files for it.
- `Modal` has an `align` prop: a design prop that belongs to the theme (as a `data-*` attribute). `AnchoredElement`'s `position` is behavior and stays.
- `AnchoredElement`'s trigger sets an inline `pointer-events: none` when disabled.
- `Input` and `Modal` have no axe-core or keyboard tests.
- `internals/animation-state/index.ts` is an internal barrel.
- `Input`, `Modal`, `AnchoredElement`, `Portal` and some modules in `hooks/` reach other folders of
  `src` through relative paths (`../../../utils/...`) instead of the `@/` alias.

Removing or renaming any of these props is a breaking change once the packages are published.

### @jarl/theme

- Plain CSS, inside the `jarl` cascade layer, tokens included, so the consumer's unlayered CSS always wins.
  The build fails on a rule outside it.
- Colors come from the tokens in `src/tokens.ts`, at two levels below the component variables: the palette (`--jarl-palette-<palette>-<shade>`)
  and the semantic colors (`--jarl-color-<role>`), which pick a palette shade per mode with `light-dark()`.
  Components read the semantic colors through their own variables (`--jarl-button-color:
  var(--jarl-color-text)`); only variants named after a color (`data-color="blue"`) read the palette. A new
  role is a new semantic color, added with its contrast pairs in `check:contrast`.
- Light and dark mode with `light-dark()`; the consumer's `color-scheme` decides.
- Every text and border color meets WCAG 2.2 AA in both modes (`check:contrast`).
- ESM only.

Pending migration: the `Modal` and `AnchoredElement` files only define variables in `:root`,
outside the `jarl` layer, and the build exempts them. They move into the layer along with the styles
that come from `@jarl/react`.

### Folder structure

- One folder per primitive (component, hook family, etc.).
- Utils are internal and grouped in domain folders (`assert`, `css`, `dom`, `react`). No barrel files
  inside those folders; import from the concrete file. Barrels (`index.ts`) exist only at the public
  entry points listed in `exports` of `package.json`.
- In `@jarl/react`, an import that leaves the primitive's folder uses the `@/` alias for `src/`
  (`@/utils/dom/getFocusableElements`, `@/hooks/useFocusable`). Imports inside the same primitive stay
  relative (`../hooks/useButton`, `../types/Button.types`). In `hooks/` and `utils/`, an import from
  another top-level folder or another utils domain uses `@/` too. The build rewrites the alias to
  relative paths in the JavaScript and the declarations, and fails if any import in `dist` is neither
  relative nor a dependency or peer dependency, so `@/` never reaches consumers.
- Hooks receive refs only (not elements, not "element or ref"). Pending: `useClickOutside`,
  `useDisableBackgroundScroll` and `useFocusTrap` still accept either, through `extractElementFromRef`,
  which `useMutationObserver` and `Modal` also use. It is pending removal; do not use it in new code.

### Conventions

- `Button` is the reference component: new components follow its API shape, prop naming, ref
  forwarding, typing, tests and documentation page. When unsure, look at `Button` first.
- Imports: Biome sorts them (external, `@jarl`, `@/`, relative; values before types in each block) and
  enforces `import type`. Two things it cannot fix, so keep them by hand: a type and a value from the
  same module go in one import (`import { type ReactNode, useState } from 'react'`), and CSS imports go
  last.
- No polymorphic `as` prop. A component renders one fixed element; a non-native element goes through
  the hook with an explicit signal (`nativeButton: false`), and a link is an `<a>` with the theme's
  class.

### Modals

- Modals use the library's own portal-based implementation, not the native `<dialog>` element. Do not
  suggest migrating to `<dialog>`.
- Nested modals must be supported (focus trapping, Escape handling, scroll lock and stacking must work
  when a modal opens another modal), even though it is not a recommended UX pattern.

## Accessibility

Every interactive component must be keyboard operable and expose correct ARIA roles, states and
relationships. Follow the WAI-ARIA Authoring Practices pattern for the widget type and cover keyboard
behavior in tests (including an axe-core check, as in `Button.a11y.test.tsx`).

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
