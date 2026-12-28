---
'@jarl-ui/react': patch
---

Checkbox: Type the `role` that `useCheckbox` returns as the one you pass. With `role: 'menuitemcheckbox' as const`, the result was `never` and did not compile. When your props can carry any `role`, the returned one is no longer typed as `'checkbox'`: code that relied on that type, such as a variable annotated with `UseCheckboxReturn<HTMLDivElement, UseCheckboxProps<HTMLDivElement>>`, may need the wider one.
