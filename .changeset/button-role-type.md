---
'@jarl-ui/react': patch
---

Button: Type the `role` that `useButton` returns as the one you pass. With `role: 'menuitem' as const`, the result was `never` and did not compile. When your props can carry any `role`, the returned one is no longer typed as `'button'`: code that relied on that type, such as a variable annotated with `UseButtonReturn<UseButtonProps>`, may need the wider one.
