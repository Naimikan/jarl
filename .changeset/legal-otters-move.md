---
'@jarl/react': patch
---

Button: components join their `jarl-*` class with the consumer's `className` through a smaller
internal helper instead of `cx`, which cuts about 100 B from each component in the consumer's bundle.
`useFocusable` no longer builds its tag lists on every render. `cx` is still exported from
`@jarl/react/utils`.
