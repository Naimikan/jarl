---
"@jarl-ui/react": patch
---

Switch: Keep showing the `checked` you pass when the form is reset, which React also does after a form action. The switch went back to its first value, and your state did not know.
