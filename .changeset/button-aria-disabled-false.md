---
'@jarl-ui/react': patch
---

Button: Announce a button with `disabled` and `focusable` as disabled when it also has `aria-disabled={false}`. The same goes for a disabled non-native element with `useButton`, `focusable` or not, and for the stepper buttons of `InputNumber` at their limit.
