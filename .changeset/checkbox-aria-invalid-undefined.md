---
'@jarl-ui/react': patch
---

Checkbox: Announce an `invalid` checkbox as invalid when it also gets `aria-invalid={undefined}`. Any other `aria-invalid` you pass still wins.
