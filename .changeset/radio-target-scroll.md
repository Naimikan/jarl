---
"@jarl-ui/theme": patch
---

Radio: Stop the click target of a circle at the end of a container from making it scroll, by up to 4px. In a flex or grid container with `align-items: baseline`, the bottom of the circle is on that line now, so the radio is 4px higher. If your CSS puts the text of `.jarl-radio-label` first, in a line with other text, add `vertical-align: baseline` to it: without it the label sits 4px low.
