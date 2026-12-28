---
'@jarl-ui/theme': patch
---

InputNumber: Keep the digits the same width, and no gap around stepper buttons rendered as a `Button`, when `input.css` loads after `input-number.css` or `index.css`. The focus ring of those buttons is no longer cut off when `button.css` loads last.
