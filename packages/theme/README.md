<p align="center">
  <img width="120" src="https://raw.githubusercontent.com/Naimikan/jarl/main/apps/website/public/jarl.png" alt="" />
</p>

<h1 align="center">@jarl-ui/theme</h1>

<p align="center">The official theme for <a href="https://www.npmjs.com/package/@jarl-ui/react">@jarl-ui/react</a>, the headless components of <a href="https://naimikan.github.io/jarl/">Jarl</a>.</p>

Design tokens and component styles in plain CSS, for light and dark mode. The colors come at two
levels: a palette (`--jarl-palette-blue-500`) and semantic colors named by role
(`--jarl-color-text`, `--jarl-color-surface`...), which the components read. What floats over
the page has its own shadow, `--jarl-shadow-floating`. The tokens and the component styles live in the
`jarl` cascade layer, so your own CSS overrides them without extra specificity. The text colors and control
borders of every component are checked against WCAG 2.2 AA contrast in both modes.

> Jarl is in early development. Until 1.0, minor versions can include breaking changes.

## Installation

```bash
pnpm add @jarl-ui/react @jarl-ui/theme
```

`@jarl-ui/react` and `@jarl-ui/theme` are released together: install the same version of both. The theme
styles the classes and `data-*` attributes the components render, so a theme from another version may
not match them.

## Usage

Load the stylesheet once, at the root of your application:

```css
@import "@jarl-ui/theme/index.css";
```

Or only the tokens and the components you use. The component files read the color tokens, so
`tokens.css` goes with them:

```css
@import "@jarl-ui/theme/tokens.css";
@import "@jarl-ui/theme/button.css";
@import "@jarl-ui/theme/checkbox.css";
@import "@jarl-ui/theme/dialog.css";
```

Each component the theme styles has its own file: `button.css`, `checkbox.css`, `dialog.css`,
`input.css`, `input-number.css` (InputNumber also needs `input.css`), `switch.css` and
`tooltip.css`.
`@jarl-ui/theme/tokens.css` alone contains only the design tokens (CSS variables), if you write
your own component styles.

Components take the theme's options as `data-*` attributes. The helpers build them with types:

```tsx
import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

export const SaveButton = () => (
  <Button type="submit" {...buttonTheme({ color: 'blue', variant: 'outline' })}>
    Save
  </Button>
);
```

With Tailwind CSS v4, place the `jarl` layer between Tailwind's `base` and `components` layers, before
the imports:

```css
@layer theme, base, jarl, components, utilities;

@import "tailwindcss";
@import "@jarl-ui/theme/index.css";
```

See [Using with other CSS](https://naimikan.github.io/jarl/docs/theme/integration) for other layers and
ways to adjust the theme.

## Browser support

Plain CSS with native nesting, cascade layers, `color-mix()` and `light-dark()`: Chrome and Edge 123,
Firefox 120, Safari 17.5 or later.

## Documentation

Theme options, CSS variables and tokens: **[naimikan.github.io/jarl](https://naimikan.github.io/jarl/)**.

For AI agents, the same pages in Markdown: [llms.txt](https://naimikan.github.io/jarl/llms.txt).

## License

[MIT](https://github.com/Naimikan/jarl/blob/main/packages/theme/LICENSE)
