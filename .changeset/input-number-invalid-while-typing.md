---
"@jarl-ui/react": patch
---

InputNumber: Do not mark a number as invalid while more digits can still bring it within `min` and `max`, such as the `2` of `25` with `min={18}`, until the user leaves the field or presses Enter.
