<p align="center">
  <img width="120" src="https://raw.githubusercontent.com/Naimikan/jarl/main/apps/website/public/jarl.png" alt="" />
</p>

<h1 align="center">@jarl/react</h1>

<p align="center">Headless, accessible React components. Part of <a href="https://naimikan.github.io/jarl/">Jarl</a>, just another React library.</p>

Every component handles behavior, state and accessibility (WAI-ARIA patterns, keyboard support) and
renders plain HTML. Style it with your own CSS, or with
[`@jarl/theme`](https://www.npmjs.com/package/@jarl/theme), the official theme.

ES modules only, no runtime dependencies, and one module per file, so your bundler keeps only what you
import.

> Every component but `Input` renders no styles at all. `Input` still ships some CSS of its own; it moves
> to `@jarl/theme` before 1.0.

> Jarl is in early development. Until 1.0, minor versions can include breaking changes.

## Installation

```bash
pnpm add @jarl/react @jarl/theme
```

Requires React 19.2 or later. `@jarl/react` and `@jarl/theme` are released together: install the same
version of both.

## Usage

Each component has its own entry point:

```tsx
import { Button } from '@jarl/react/button';

export const SaveButton = () => <Button type="submit">Save</Button>;
```

To use the official theme, load its stylesheet once, at the root of your application:

```css
@import "@jarl/theme/index.css";
```

Some components rely on newer browser features, such as the Popover API: see
[Browser support](https://naimikan.github.io/jarl/docs/get-started/installation/#browser-support).

## Documentation

Components, examples and accessibility notes: **[naimikan.github.io/jarl](https://naimikan.github.io/jarl/)**.

## License

[MIT](https://github.com/Naimikan/jarl/blob/main/packages/react/LICENSE)
