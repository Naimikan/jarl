---
'@jarl-ui/react': patch
---

InputNumber: Announce an invalid field as invalid when it also gets `aria-invalid={undefined}`: with `invalid`, out of `min` and `max`, or with a text that is not a number. Any other `aria-invalid` you pass still wins.
