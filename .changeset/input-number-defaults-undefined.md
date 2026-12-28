---
'@jarl-ui/react': patch
---

InputNumber: Keep its own `inputMode`, `autoComplete` and `spellCheck` when they are `undefined`, so a phone still shows the numeric keyboard. Any other value you pass still wins.
