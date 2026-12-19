---
'@jarl/react': patch
---

Button: components join their `jarl-*` class with the consumer's `className` through a smaller
internal helper, which cuts about 100 B from each component in the consumer's bundle. `cx` is no
longer exported from `@jarl/react/utils`; use `clsx` or a similar package instead. `useFocusable`
no longer builds its tag lists on every render.
