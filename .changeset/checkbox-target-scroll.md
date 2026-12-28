---
"@jarl-ui/theme": patch
---

Checkbox: Stop the click target of a box at the end of a container from making it scroll, by up to 4px. In a flex or grid container with `align-items: baseline`, the bottom of the box is on that line now, so the checkbox is 2px higher. If your CSS puts the text of `.jarl-checkbox-label` first, in a line with other text, add `vertical-align: baseline` to it: without it the label sits 2px low.
