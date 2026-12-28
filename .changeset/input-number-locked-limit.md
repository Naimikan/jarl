---
"@jarl-ui/react": patch
---

InputNumber: Correct a typed value that is out of `min` and `max`, or has more decimals than the format, when the field is disabled or made read-only before it loses the focus or you press Enter. `onValueChange` is called then, as in a field that is not locked.
