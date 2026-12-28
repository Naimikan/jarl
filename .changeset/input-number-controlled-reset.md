---
"@jarl-ui/react": patch
---

InputNumber: Keep the state of a controlled field when its form is reset, which React also does after a form action. The number was lost, or replaced by `defaultValue`. With `value`, `onValueChange` is no longer called with the reason `'reset'`: if you relied on it, change the state in the button that resets the form.
