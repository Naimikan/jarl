---
"@jarl-ui/react": patch
---

useCheckbox: Forget the press on a non-native element that is disabled while Space is held on it, so that a later press that ends there does not toggle it. This also fixes `useSwitch`.
