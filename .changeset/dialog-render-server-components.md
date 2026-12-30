---
"@jarl-ui/react": patch
---

Dialog: Render the element in the `render` of `DialogTrigger`, `DialogClose`, `DialogTitle` or `DialogDescription` when a Server Component passes it. In development, and in long pages or with an async component, the part could render its own element instead.
