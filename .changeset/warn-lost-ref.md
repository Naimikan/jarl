---
'@jarl-ui/react': patch
---

useFloating: Warn in development when the element is open but cannot be shown, because a `ref` next to `{...getFloatingProps()}` replaced the hook's. `useAnchored`, `useDialog` and `useTooltip` warn too.
