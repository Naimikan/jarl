---
"@jarl-ui/react": patch
---

InputNumber: Read a pasted amount with an abbreviated currency, or with a space before its sign. `12,00 kr.` was read as `1200` in Danish, and `" -12"` as `12` in French.
