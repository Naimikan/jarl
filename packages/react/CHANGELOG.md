# @jarl-ui/react

## 0.1.1

### Patch Changes

- [#184](https://github.com/Naimikan/jarl/pull/184) [`3df7911`](https://github.com/Naimikan/jarl/commit/3df79114dd21e9b7b2cd2db33184a539f90265c9) Thanks [@Naimikan](https://github.com/Naimikan)! - Link the documentation in Markdown (`llms.txt`) from the README, for AI agents.

- [#199](https://github.com/Naimikan/jarl/pull/199) [`6b9157a`](https://github.com/Naimikan/jarl/commit/6b9157a1e7bd0bfceed2279f194ea5aa37ebb6d2) Thanks [@Naimikan](https://github.com/Naimikan)! - Update the link of the README to the browser support table, which is now in the Project status page.

- [#196](https://github.com/Naimikan/jarl/pull/196) [`4b24664`](https://github.com/Naimikan/jarl/commit/4b24664f9cc9379f2a3a1264a5737e2feddea862) Thanks [@Naimikan](https://github.com/Naimikan)! - Include the skill for AI agents in the package, in `skills/jarl`, so it matches the installed version. `npx skills sync` links it for your agent.

- [#205](https://github.com/Naimikan/jarl/pull/205) [`e177d3d`](https://github.com/Naimikan/jarl/commit/e177d3d8ee55d33737b2a62bf72c0bf16127293c) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Add `Switch`, for a setting that applies at once, with `SwitchControl` and `SwitchThumb` to put an icon or any other content in its thumb, and the `useSwitch` hook. The theme styles it in `switch.css`.

- [#191](https://github.com/Naimikan/jarl/pull/191) [`f2f8539`](https://github.com/Naimikan/jarl/commit/f2f85393b34e9eedfc33849dce6209a00041be40) Thanks [@Naimikan](https://github.com/Naimikan)! - useFloating: Warn in development when the element is open but cannot be shown, because a `ref` next to `{...getFloatingProps()}` replaced the hook's. `useAnchored`, `useDialog` and `useTooltip` warn too.

## 0.1.0

### Minor Changes

- First release, with the components and hooks below. Until 1.0, a minor version can include breaking changes.
- Button: A native button with the disabled state handled, and `useButton` to give another element the behavior of a button.
- Checkbox: A native checkbox with a label, an indeterminate state, an invalid state and a disabled state that can keep focus.
- Dialog: Modal and non-modal dialogs that handle focus, Escape and presses outside, also when one opens another. A modal one also stops the page from scrolling.
- Input: A native text field with an `onValueChange` callback, and `InputGroup` to put a unit, an icon or a button around it.
- InputNumber: A number field with keyboard steps, formatted values and optional stepper buttons.
- Tooltip: A short message next to a control, on hover and on keyboard focus.
- `useFloating` shows an element above the page and closes it with Escape or a press outside.
- `useAnchored` places a floating element next to the one that opens it, with CSS anchor positioning.
