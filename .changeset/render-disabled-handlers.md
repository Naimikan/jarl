---
'@jarl-ui/react': patch
---

Dialog: Do not run `onClick`, the key handlers and the ones that start a press of the element in the `render` of a disabled `DialogTrigger` or `DialogClose`, as in `render={<Button onClick={save} />}`. It also applies to the stepper buttons of `InputNumber`.
