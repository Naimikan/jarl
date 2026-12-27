---
name: verify
description: Check a Jarl change in a real browser before committing it. Use it when what a browser shows or does changed (a component, a hook, the theme, the website's UI), not for text, tests, types or tooling.
metadata:
  internal: true
---

The unit tests run without CSS or layout, so they miss what most website fixes so far were about: the
layout on a phone, clipped focus rings, sticky elements and dark mode.

1. Start `website` or `playground` (Storybook) from `.claude/launch.json`. Both build the packages first.
   After another edit in `packages/`, run `pnpm devbuild` and reload: they read `dist`, not the source.
2. Check what changed, and the pages that share its styles:
   - The states that apply from "States to cover" in `packages/react/CONVENTIONS.md`.
   - 320, 375 and 1280 pixels wide: nothing makes the page scroll sideways.
   - Light and dark mode.
   - Only the keyboard: the whole focus ring shows, and Escape closes one layer at a time.
   - An overlay: open another one from inside it.
   - No errors in the console.
3. The search has no index in development. To try it, run `pnpm build` and serve `apps/website/out` under
   `/jarl/`.

A bug found here gets a test before its fix, when a test in the repo can see it.

Say what you checked, with a screenshot when the change is visual, and what you could not check, such as
touch, forced colors or a screen reader.
