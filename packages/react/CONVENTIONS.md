# Component conventions (headless)

Button is the reference implementation. Every new component follows the same rules.

## Layers

1. **Hook** (`useX`): behavior, state and ARIA. Returns props to spread on an element. Public.
2. **Component**: renders the element(s) using the hook. No styles, no layout decisions.
3. **`@jarl-ui/theme`**: all the CSS. It only talks to the component through the contract below.

## Rules

1. Every part renders **one** element, spreads `...rest`, forwards `ref` and merges `className`.
   Exception: a form control with a label as `children` (`Checkbox`) wraps itself in a fixed `<label>`
   with its own `jarl-<name>-label` class, with the children in a `<span>`. That label takes no props:
   `ref`, `className` and the rest still go to the control. A form control whose visible value is not
   the submitted one (`InputNumber`, which may show `1.234,50 €`) renders an `<input type="hidden">`
   beside it, with the `name` and the plain value; it takes no other props. A root that only holds state
   for its parts (`Dialog`) renders no element and takes no `ref` or `className`.
2. The consumer's event handlers always run first and can cancel ours with `event.preventDefault()`
   (`composeEventHandlers`). If the component is disabled, no handler that
   starts something or changes the value runs (`NO_ACTIVATION`), and its clicks, double clicks and changes do
   not reach a container.
   Hover, focus and the end of a press stay: a tooltip can say why, and a press that started before ends.
   So do the handlers of the capture phase, and all of them in a consumer's own `<fieldset disabled>`, which
   no hook sees.
3. Start from the closest native element that can meet the APG pattern, and add only what it lacks: do
   not reimplement what the browser already does. When the native control falls short (`InputNumber` is a
   text `<input role="spinbutton">`, since `type="number"` cannot show a formatted value), the docs say
   when to use it instead of the native one. Keyboard logic only runs when the hook is told the element is not native (`nativeButton: false`);
   it is never guessed from the tag.
4. State is exposed as `data-*` attributes (`data-disabled`, `data-active`, `data-state`...), driven by
   React state. Never `setAttribute` on the DOM. Exception: a state the native element already exposes
   to CSS (`:checked`, `:indeterminate` on an `<input>`) is not copied, because a copy would miss changes
   React does not see, such as `form.reset()`. A non-native element still gets the `data-*` attribute.
   A state with no HTML attribute (`indeterminate`) is exposed as `data-*` too, from the prop, so the
   server-rendered HTML shows it before hydration.
5. No design props: no `variant`, `color`, `size`, `align`, `position`. The consumer passes `data-*`
   and the theme (or their CSS) reads them.
6. The component works with **no CSS loaded**. Inline styles only for computed or essential values.
7. Nothing reads `ref.current` during render and nothing touches `document` / `window` in render. Hooks
   take refs, never an element or "an element or a ref".
8. No `querySelector` to coordinate components. Use context or a shared registry.
9. Default classes (`jarl-<name>` on the component, `jarl-<name>-<part>` on its parts, like
   `jarl-dialog-close`) exist only as the theme's contract. Document them. The theme may add
   layout classes that no component renders, for the consumer's own elements (`jarl-dialog-footer`): name
   them after the component and document them as theme classes.
10. Public API = hook + component + types, exported by name (no static properties like `Dialog.Content`).
11. `'use client'` goes on every module that uses React state/effects/context **and is reachable from a public
    entry point** (components, and the hooks we export). Not on utils, constants, helpers or internal hooks:
    those values would become client references when imported from a Server Component.
12. No polymorphic `as` prop. A component renders one fixed element by default. A part that composes
    with other elements (a `Trigger`, a `Close`, a `Title`) takes a `render` prop instead, through the
    internal `useRender` hook: an element (`render={<Button>Edit</Button>}`) carries its own text and props
    and gets the part's merged in, and a function (`render={(props) => <a {...props} />}`) gets the props to spread. Its type is
    `RenderProp`. The part's `ref` points at whatever element it renders, so it is typed
    `Ref<HTMLElement>`, not the default element's type. A value the part sets without being asked
    (`type="button"`, a label, an icon) goes in the `defaults` of `useRender`, so the element's own wins. An
    element in `render` can arrive deferred from a Server Component: read it with `resolveElement`, not with
    `isValidElement`. Each part decides whether it takes `render`; `Button` and `Checkbox` do not. Another element for them goes through the hook with an explicit
    signal (`nativeButton: false`, `nativeInput: false`), and a link is just an `<a>` with the theme's
    class.
13. Form controls are used inside forms, often managed by a form library. They render the native
    control and behave like it: `name`, `value`, `required` and `form` reach the element, it shows up in
    `FormData` and follows `form.reset()`, `ref` points at the element, `onChange` and `onBlur` get the
    native events, and a value written on the element from outside stays. Controlled use works with the
    native props (`checked`/`value` and `onChange`) and with the component's own callback
    (`onCheckedChange`...). Cover this in `<Name>.form.test.tsx`, as in Checkbox, without depending on
    any form library.
14. Public types are written, not inferred (`isolatedDeclarations` is on). A component is typed as
    `JarlComponent<NameProps>` and sets `displayName` to `Jarl.<Name>`. A hook's return type is named
    `Use<Name>Return` and exported next to `Use<Name>Props`.
15. An effect only syncs with something outside React: a DOM API, a listener, a timer. What can be computed
    is computed during render, and what answers an event goes in its handler
    ([You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)).

## Documentation page

Every component page in `apps/website/content/docs/components/<name>/page.mdx` follows the Button page,
in this order. Leave out a section only when it has nothing to say (a single-part component still gets
"Anatomy").

1. **`# Name`** and a lead paragraph of one sentence: what it does. The page adds a row of links under it: the
   WAI-ARIA pattern, or the native element of a component without one (`reference` in `NAVIGATION`), the source, the
   page as Markdown and the size.
2. **`<Demo>`**: the component in its most common use, with its code. After it, short paragraphs on when
   to use it or something else (Button vs link, Checkbox vs Switch...), what it renders and how to write it. See "The
   demo" below.
3. **`## Import`**: the import line and the theme stylesheet.
4. **`## Anatomy`**: the parts and the HTML they render.
5. **`## Examples`**: one `###` per use case. The demo is the first example: do not repeat it. When it
   shows something else, start with a "Basic usage". Each one has a sentence that says _why_ and _when_, the
   preview, the code, and any accessibility note that applies. Code samples use the plain Jarl API
   (`data-*` or the theme helper), never the website wrappers.
6. **`## Theming`**: the `data-*` values the theme styles, the theme helper, CSS variables and how to
   bring your own CSS.
7. **`## Accessibility`**: the APG pattern it follows, a keyboard table, roles and attributes, what the
   theme guarantees (WCAG 2.2) and what stays with the consumer.
8. **`## Known limitations`**.
9. **`## API reference`**: props of each part, hook options and returned props, data attributes, CSS
   variables. The props and hook option tables are generated from the types with
   `<ApiTable entry="<name>" type="<Name>Props" />` and
   `<ApiTable entry="<name>" label="Option" type="Use<Name>Props" />`. They list the props Jarl declares:
   every one needs JSDoc or the build fails, and `@default` when it has a default.
   Do not list the same props twice: when a hook takes the same props as its component (`useDialog`), link
   to the table of the component. When a part or a hook takes the ones of another type and a few more, link to
   that table and leave them out with `omit="button/ButtonProps"`. A hook whose handlers have another type
   (`useCheckbox`, for any element) keeps its whole table.
   Below the table, say what happens to `className`, `ref` and the native props. The returned props,
   data attributes and CSS variables are written by hand.

The demo:

- `<Demo preview={...} live={[...]}>` takes a fenced code block, as `Example` does. It shows the component with the
  theme or without it, its code, and the HTML it renders at each moment.
- `live` says what changes in the HTML when people use the component, and the page shows it under the demo: two
  elements at most, each with a `select`, the attributes that tell it apart (`keep`) and the ones that change (`live`),
  or a `state` such as `:checked` when no attribute changes. `mark` is for changes that only the whole HTML shows.
  Leave `live` out when nothing changes, as in Button.
- Nothing moves while people use the demo, except in the whole HTML on a narrow screen, where a longer line may take
  one more. An overlay does not open over the HTML under it.
- An element that is only there to lay out the demo takes `data-demo-layout`, which leaves it out of the HTML.

Writing rules:

- Write for someone who wants to use Jarl: what it does and what to do with it. Why Jarl was designed that
  way, what it chose not to have, what CI checks and how this repository works stay out ("design decisions
  belong to the theme", "this is on purpose"). Say what to use, not which prop is missing. A limitation the
  user will run into goes in "Known limitations".
- `Button` is the reference for this repository, not for the reader. Outside its own page, name it only when the
  text is about it, and take the examples from different components.
- Headings are plain words (no backticks or symbols): the table of contents builds its links from them.
- Every example is an `<Example preview={...}>` with the fenced code block inside it (blank lines around
  the fence). It renders Preview and Code tabs and a copy button. Previews that need state live next to
  the page as `<Name>Example.tsx` client components.
- In previews, keep text children on the same line as their JSX tags (`<Button>Save</Button>`): MDX wraps
  text on its own line in a `<p>`, which adds margins inside the component.
- Every claim is checked against the source and the tests; nothing describes planned behavior as if it
  existed.
- The site is built from `main`, so say what npm does not have yet. The page and the card of a new entry point
  get their notice by themselves when the page has its name. For a new prop, attribute or look of one that is released, write
  `<Unreleased after="x.y.z">what is new.</Unreleased>` where it is explained, with the version in
  `package.json`: it goes away with the next one, so change it if a release goes out before your pull
  request. No test can tell that one is missing.

A hook family in `src/utilities` gets its page in `apps/website/content/docs/utilities/<name>/`, in the
same order, titled with the hook's name (`# useFloating`). Its row of links has the source and the size, of the
hook alone when `.size-limit.mjs` measures it.

Add the page to `NAVIGATION` in `apps/website/constants/index.ts`: a component in its group of the
Components section (Actions, Forms, Overlays...), a utility in Utilities, with the `entry` that exports it. The
sidebar, the previous and next links, the sitemap and the static pages all come from that list. A component also
needs its card on the Components page: a `description` in that list, one line on what it is for, and a preview in
`apps/website/components/ui/ComponentCards.tsx`. A new group needs its heading and its `<ComponentCards />` in
`content/docs/components/page.mdx`. Give the story the same place
(`title: 'Components/Forms/Checkbox'`, `'Utilities/useFloating'`); the story of a component's hook goes
next to the component (`'Components/Overlays/useDialog'`).

## Versioning and changesets

`@jarl-ui/react` and `@jarl-ui/theme` are released together and always share a version number (`fixed` in
`.changeset/config.json`). A release publishes both, even when only one changed. Users install the same
version of each; there is no compatibility table to keep.

The packages do not depend on each other on npm, but they share a contract: the `jarl-<name>` classes and
the `data-*` attributes the components render, which the theme styles. Changing that contract is a
breaking change for both packages, even if the theme's code did not change:

- Removing or renaming a class, a `data-*` attribute or one of its values, or a part's element.
- Changing the DOM structure the theme's selectors rely on.

A change is breaking too when it asks users who followed the docs of the last release to edit their code or
their CSS, even if the contract stays the same: an asterisk that the theme starts to draw, where the docs said
to mark the control in its text. Fixing a behavior that the docs never promised is not breaking. No test can
tell: check it by hand when you write the changeset.

Adding a new attribute, value or class is not breaking. While the version is `0.x`, breaking changes are
released as **minor** and everything else as **patch**; from `1.0` on, breaking changes are **major**.

Every PR that changes what a published package does or contains adds a changeset (`pnpm changeset`). A change
to its tests does not need one. Write the changeset's description for the user, and start it with the
component it is about, if it is only one, followed by a colon. The website's Releases page groups changes by
that name; without it, the change goes under "General changes". Say what Jarl does now with a subject ("A
disabled `Button` no longer..."), and keep the imperative for what the reader has to do. It is checked by
hand.
The same change in several components is one changeset, with no component at the start: it names the parts it
reaches. [RELEASING.md](../../RELEASING.md) explains what happens next, and the summary that a version with a
breaking change needs.

```md
Button: A disabled `Button` no longer calls `onPaste` or `onDrop`.
Checkbox: The theme adds an asterisk to the text of a required checkbox. If you wrote one there, remove it.
`DialogTrigger`, `FieldError` and `TooltipTrigger` now render the element of a Server Component in `render`.
```

## States to cover

Many bugs were in a state nobody had looked at. List the ones that apply before writing the code. Value,
Content, Place and the disabled states each have a story, or a control in one; the rest is checked on those
stories, in a browser. What happy-dom can see also gets a test, and what needs real Tab, mouse or touch, a
browser test (`<Name>.browser.test.tsx`, as in Dialog). A story with something to open opens it in
its `play` function, so the story tests check it with axe.

- **Interaction**: hover, keyboard focus (the whole ring shows), pressed, disabled, disabled and `focusable`
- **Value**: empty, invalid, read-only, checked, indeterminate, at a limit
- **Content**: long text with no room, no text (an icon with an `aria-label`)
- **Place**: inside a dialog or a popover, nested in itself, in a container that scrolls
- **Screen**: 320px wide, dark mode, forced colors, reduced motion
- **Input**: mouse, touch (tap, hold, a scroll that starts on it), keyboard only

## Shared tests

A rule for every component is checked in one place, over all the components it applies to, in
`src/__tests__`. A test per component only finds what its author thought of: six controls ran handlers while
disabled, with the rule written and a test of the disabled state in each one.

| Test                                                                   | What it checks                                                                                  |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `props-contract.test.tsx`                                              | Rules 1, 2 (disabled), 12 (deferred) and 14 (`displayName`): attributes, `ref`, class, handlers |
| `ssr.test.tsx`                                                         | Rule 7: it renders on the server                                                                |
| `theme-contract.test.tsx`                                              | Rule 9: the classes and attributes the theme styles are the ones rendered                       |
| `form-reset.browser.test.tsx`                                          | Rule 13: the reset button of a form, also when the reset is cancelled                           |
| `controlled-reset.browser.test.tsx`                                    | Rule 13: a controlled field after a reset or an action                                          |
| `typed-before-hydration.browser.test.tsx`                              | Rule 13: a change made before the page hydrates stays                                           |
| `interrupted-gestures.browser.test.tsx`                                | A gesture that starts in one state and ends in another                                          |
| `consistent-states.browser.test.tsx`                                   | The same state looks the same in every component                                                |
| `theme-load-order.browser.test.tsx`                                    | The theme does not depend on the order of its CSS files                                         |
| `centered-marks`, `click-targets`, `long-labels` (`.browser.test.tsx`) | The look of the small controls and their labels                                                 |

- `shared-tests.test.ts` fails until each of them imports a new component, or its list says why it is left
  out. It cannot tell whether the test does anything with it: that is for you and the review.
- What the order of the listeners or the browser's default action decides (a reset, a submit, a click, a
  focus) is tested with a real press, in a browser test. A scripted event (`fireEvent`, `form.reset()`) runs
  the microtasks at another time: a test with one passed while the reset button failed.

## Checklist for a component PR

What the linter, the types and CI already check is not listed.

- [ ] Hook, component and types exported from the component's `index.ts` (rules 10 and 14)
- [ ] Styles in `packages/theme/src/components/<name>/styles.css`, with their `./<name>.css` entry in the theme's `exports`
- [ ] Tests: the component (native element, disabled, ref/className/rest props, no inline styles) and the hook (non-native element)
- [ ] Accessibility tests: keyboard behavior and an axe-core check (`<Name>.a11y.test.tsx`, as in Button)
- [ ] For a form control: form tests (`<Name>.form.test.tsx`, as in Checkbox), see rule 13
- [ ] The component in the shared tests (see "Shared tests"), and its entry in `.size-limit.mjs`
- [ ] The component in the gallery of `theme-load-order.browser.test.tsx` (`src/__tests__`), next to and inside the components it is used with, and on the same element as them through `render`, with their variants
- [ ] Stories in `apps/playground/src/stories`, titled after the component's place in the sidebar, for the states that need one (see "States to cover")
- [ ] Docs page following "Documentation page" above, including the data attributes and CSS variables, and listed in `NAVIGATION`
- [ ] Every other place that lists or names components, such as the READMEs, `skills/jarl/SKILL.md` and "Browser support" in Project status. After a rename, nothing still uses the old name
- [ ] Tried in a browser, with touch too if it handles the pointer: a ghost click on touch once went unnoticed
- [ ] A changeset (see "Versioning and changesets")

A public hook family that is not a component goes in `src/utilities/<name>/` and follows the same
checklist, minus the parts about the component and the theme: its `index.ts` barrel, an entry in the
`exports` of `package.json`, its hooks in `ssr.test.tsx` and `props-contract.test.tsx`, and its entry in `.size-limit.mjs`.
