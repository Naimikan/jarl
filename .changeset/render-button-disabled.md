---
'@jarl-ui/react': patch
---

Button: Keep `data-disabled` when the part that renders it is disabled and `focusable`, as in `<DialogTrigger disabled focusable render={<Button />} />` or an `InputNumberIncrement` at its limit. It was announced as disabled, but did not look so.
