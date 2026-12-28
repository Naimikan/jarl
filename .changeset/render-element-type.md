---
'@jarl-ui/react': patch
---

Dialog: Keep the `type` of the element in the `render` of `DialogTrigger` and `DialogClose`, and its `role` and `tabIndex` with `nativeButton={false}`, as in `render={<div role="menuitem" tabIndex={-1}>Rename</div>}`. The defaults of the part replaced them. With `render`, put the text and every prop on your element.
