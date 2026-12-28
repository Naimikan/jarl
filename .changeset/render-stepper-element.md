---
'@jarl-ui/react': patch
---

InputNumber: Keep the `aria-label`, `tabIndex`, `type` and content of the element in the `render` of `InputNumberIncrement` and `InputNumberDecrement`, as in `render={<Button aria-label="One more">+</Button>}`. The label, the tab stop and the icon of the stepper replaced them. An element with only an icon now needs its own `aria-label`.
