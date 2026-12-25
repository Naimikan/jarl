# @jarl-ui/react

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
