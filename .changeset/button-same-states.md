---
"@jarl-ui/theme": patch
---

Button: Look like the form controls in the same states. Disabled, it has their fill and border; its focus ring is 2px away instead of 4px; its colors take 120ms to change, and none with reduced motion; and at the default text size it is 40px tall, like an Input. The border of a `solid` or color button now follows its fill on hover and while pressed: set `--jarl-button-hover-border-color` and `--jarl-button-active-border-color` to give it another color. To get the old values back, set `--jarl-button-py` to `0.375rem`, `--jarl-button-focus-outline-offset` to `4px`, `--jarl-button-disabled-bg` to `var(--jarl-color-surface)` and `--jarl-button-disabled-border-color` to `var(--jarl-color-border)`.
