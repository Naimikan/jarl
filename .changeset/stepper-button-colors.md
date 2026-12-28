---
'@jarl-ui/theme': patch
---

InputNumber: Show the colors of a `Button` in the `render` of a stepper button, whatever the order of the CSS files. The icon of a `solid` one could not be seen. The variables of `Button` set those colors, not `--jarl-input-number-stepper-*`, and the button keeps the shape of a stepper, with no border of its own.
