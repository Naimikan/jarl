---
'@jarl-ui/react': patch
---

`Dialog`, `useFloating` and `useAnchored` stay open when Escape closes the open list of a native `<select>` inside them. With `appearance: base-select`, a press outside a modal `Dialog` also closes only the list, and `Tab` from the last control no longer leaves it open.
