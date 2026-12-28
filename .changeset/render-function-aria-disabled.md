---
'@jarl-ui/react': patch
---

Button: Keep `aria-disabled` with `focusable`, and `tabIndex` with `focusable={false}`, on a `Button` in a `render` function, as in `<DialogTrigger disabled render={(props) => <Button {...props} focusable />} />`. It looked disabled, but was announced as enabled. A non-native element with `useButton` in the `render` of a disabled part is no longer in the tab order.
