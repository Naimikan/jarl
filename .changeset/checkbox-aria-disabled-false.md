---
'@jarl-ui/react': patch
---

Checkbox: Announce a checkbox with `disabled` and `focusable` as disabled when it also has `aria-disabled={false}`. The same goes for a disabled non-native element with `useCheckbox`, `focusable` or not.
