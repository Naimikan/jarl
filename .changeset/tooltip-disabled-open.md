---
"@jarl-ui/react": patch
---

Tooltip: Call `onOpenChange(false)`, with the reason `programmatic`, when `disabled` turns on while `open` is `true`. The tooltip opened again once enabled, even with nobody on the trigger.
