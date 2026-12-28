---
'@jarl-ui/react': patch
---

InputNumber: Leave the tab order with `focusable={false}` when it also gets `tabIndex={undefined}`. Any other `tabIndex` you pass still wins.
