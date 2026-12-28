---
'@jarl-ui/react': patch
---

Button: Keep the button role of a `useButton` with `nativeButton: false` when it gets `role={undefined}`. Any other `role` you pass still wins.
