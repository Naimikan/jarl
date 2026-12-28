---
"@jarl-ui/theme": patch
---

Button: Look like the form controls in the same states. A disabled button takes their border and, unless it is `outline` or `ghost`, their fill; one with `data-color` keeps its colors. The focus ring is 2px away instead of 4px, and the colors take 120ms to change, or none with reduced motion. With a text of 16px and a line height of 1.5, the button is 40px tall, like an Input. The border of a `solid` or color button follows its fill on hover and while pressed: it is transparent now, and one that you set with `--jarl-button-border-color` stays in every state. To get the old values back, set `--jarl-button-py` to `0.375rem`, `--jarl-button-focus-outline-offset` to `4px`, `--jarl-button-disabled-bg` to `var(--jarl-color-surface)` and `--jarl-button-disabled-border-color` to `var(--jarl-color-border)`.
