---
"@jarl-ui/react": patch
---

InputNumber: End the hold of a stepper button on the release when a handler of yours, on the button or around it, stops the `pointerup` event, and when the field is rendered in an iframe through a portal. It kept stepping.
