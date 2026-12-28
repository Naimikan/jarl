---
'@jarl-ui/react': patch
---

Switch: Announce a switch with `disabled` and `focusable` as disabled when it also has `aria-disabled={false}`. The same goes for a disabled non-native element with `useSwitch`, `focusable` or not.
