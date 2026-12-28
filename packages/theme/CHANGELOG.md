# @jarl-ui/theme

## 0.1.3

No changes in this release.

## 0.1.2

### Patch Changes

- [#213](https://github.com/Naimikan/jarl/pull/213) [`f90983e`](https://github.com/Naimikan/jarl/commit/f90983ea65c4a8c92002d9e995e4acf6d0e08232) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Keep the digits the same width, and no gap around stepper buttons rendered as a `Button`, when `input.css` loads after `input-number.css` or `index.css`. The focus ring of those buttons is no longer cut off when `button.css` loads last.

- [#214](https://github.com/Naimikan/jarl/pull/214) [`242f125`](https://github.com/Naimikan/jarl/commit/242f125a91f692e21af73757580294e476ed8091) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Show the colors of a `Button` in the `render` of a stepper button, whatever the order of the CSS files. The icon of a `solid` one could not be seen. The variables of `Button` set those colors, not `--jarl-input-number-stepper-*`, and the button keeps the shape of a stepper, with no border of its own.

- [#213](https://github.com/Naimikan/jarl/pull/213) [`f90983e`](https://github.com/Naimikan/jarl/commit/f90983ea65c4a8c92002d9e995e4acf6d0e08232) Thanks [@Naimikan](https://github.com/Naimikan)! - Say in the README to load `index.css` or the separate files, not both, and link to the page of each component for the files it needs.

## 0.1.1

### Patch Changes

- [#206](https://github.com/Naimikan/jarl/pull/206) [`993fb5e`](https://github.com/Naimikan/jarl/commit/993fb5ee2091e86503365b585287e06788d7812b) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Print the fill and the mark, so a checked checkbox can be told from an unchecked one on paper.

- [#184](https://github.com/Naimikan/jarl/pull/184) [`3df7911`](https://github.com/Naimikan/jarl/commit/3df79114dd21e9b7b2cd2db33184a539f90265c9) Thanks [@Naimikan](https://github.com/Naimikan)! - Link the documentation in Markdown (`llms.txt`) from the README, for AI agents.

- [#205](https://github.com/Naimikan/jarl/pull/205) [`e177d3d`](https://github.com/Naimikan/jarl/commit/e177d3d8ee55d33737b2a62bf72c0bf16127293c) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Add `Switch`, for a setting that applies at once, with `SwitchControl` and `SwitchThumb` to put an icon or any other content in its thumb, and the `useSwitch` hook. The theme styles it in `switch.css`.

## 0.1.0

### Minor Changes

- First release: design tokens and styles for Button, Checkbox, Dialog, Input, InputNumber and Tooltip, in light and dark mode, inside the `jarl` cascade layer.
