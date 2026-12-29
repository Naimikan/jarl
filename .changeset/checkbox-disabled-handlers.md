---
"@jarl-ui/react": patch
---

Checkbox: Do not call the handlers that start a press, such as `onPointerDown` and `onDoubleClick`, while disabled, nor let the clicks and double clicks on the control, or a change that did not happen, reach a container.
