---
"@jarl-ui/react": patch
---

InputNumber: Keep a number typed before the page hydrates, on a slow connection for example, and call `onValueChange` with it. The field went back to its first value.
