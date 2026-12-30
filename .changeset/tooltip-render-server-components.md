---
"@jarl-ui/react": patch
---

Tooltip: An element in the `render` of `TooltipTrigger` is now rendered when a Server Component passes it. In development, and in long pages or with an async component, the part could render its own element instead.
