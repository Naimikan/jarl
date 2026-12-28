---
'@jarl-ui/react': patch
---

Switch: Announce an `invalid` switch as invalid when it also gets `aria-invalid={undefined}`. Any other `aria-invalid` you pass still wins.
