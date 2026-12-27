<p align="center">
  <img width="120" src="https://raw.githubusercontent.com/Naimikan/jarl/main/apps/website/public/jarl.png" alt="" />
</p>

<h1 align="center">@jarl-ui/react</h1>

<p align="center">Headless, accessible React components. Part of <a href="https://naimikan.github.io/jarl/">Jarl</a>, just another React library.</p>

Every component handles behavior, state and accessibility (WAI-ARIA patterns, keyboard support) and
renders plain HTML. Style it with your own CSS, or with
[`@jarl-ui/theme`](https://www.npmjs.com/package/@jarl-ui/theme), the official theme.

ES modules only, no runtime dependencies, and one module per file, so your bundler keeps only what you
import.

> Jarl is in early development. Until 1.0, minor versions can include breaking changes.

## Installation

```bash
pnpm add @jarl-ui/react @jarl-ui/theme
```

Requires React 19.2 or later. `@jarl-ui/react` and `@jarl-ui/theme` are released together: install the same
version of both.

## Usage

Each component has its own entry point:

```tsx
import { Button } from '@jarl-ui/react/button';

export const SaveButton = () => <Button type="submit">Save</Button>;
```

To use the official theme, load its stylesheet once, at the root of your application:

```css
@import "@jarl-ui/theme/index.css";
```

Some components rely on newer browser features, such as the Popover API: see
[Browser support](https://naimikan.github.io/jarl/docs/get-started/project-status/#browser-support).

## Documentation

Components, examples and accessibility notes: **[naimikan.github.io/jarl](https://naimikan.github.io/jarl/)**.

For AI agents, this package has a [skill](https://github.com/Naimikan/jarl/blob/main/skills/jarl/SKILL.md) in
`skills/jarl`: see [Work with AI](https://naimikan.github.io/jarl/docs/get-started/work-with-ai/) to set up yours.
The docs are also in Markdown: [llms.txt](https://naimikan.github.io/jarl/llms.txt).

## License

[MIT](https://github.com/Naimikan/jarl/blob/main/packages/react/LICENSE)
