---
"@jarl-ui/react": patch
---

InputNumber: Do not mark a number as invalid while the user is still typing it, such as the `2` of `25` with `min={18}`, unless more digits cannot bring it back within the limits. Mark a text that is not a number when the browser stops the form, also with the focus still in the field.
