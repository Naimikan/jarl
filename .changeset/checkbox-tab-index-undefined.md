---
'@jarl-ui/react': patch
---

Checkbox: Fall back to its own `tabIndex` with `tabIndex={undefined}`, so a `useCheckbox` with `nativeInput: false` can be reached with Tab and `focusable={false}` still leaves the tab order. `useCheckbox` also keeps its role with `role={undefined}`. Any other value you pass still wins.
