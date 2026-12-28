---
"@jarl-ui/react": patch
---

useButton: Do not keep `data-active` in Chromium on a non-native element that is disabled while Space is held on it. This also fixes `DialogTrigger` and `DialogClose` with `nativeButton={false}`.
