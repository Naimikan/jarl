---
'@jarl-ui/react': patch
---

Switch: Fall back to its own `tabIndex` with `tabIndex={undefined}`, so a `useSwitch` with `nativeInput: false` can be reached with Tab and `focusable={false}` still leaves the tab order. Any other `tabIndex` you pass still wins.
