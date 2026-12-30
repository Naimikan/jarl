---
"@jarl-ui/react": patch
---

InputNumber: A number that is still being typed is no longer marked as invalid, such as the `2` of `25` with `min={18}`, unless more digits cannot bring it back within the limits. A text that is not a number is marked when the browser stops the form, also with the focus still in the field.
