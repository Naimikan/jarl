# Playground

Storybook for trying `@jarl-ui/react` components with `@jarl-ui/theme` while developing them. It is private and
not published; the documentation for users is the website (`apps/website`).

```bash
pnpm storybook   # from the repository root, http://localhost:6006
```

Stories live in `src/stories`, one file per component.

Every story is also a test. `pnpm --filter @jarl-ui/playground test` opens each one in Chromium, in light and
dark mode, runs its `play` function and then axe with the theme's CSS. A story with something to open opens
it in `play`, so axe sees it. Only violations fail a test: what axe cannot decide (the contrast of a button
under another panel) shows in Storybook's accessibility panel. Install the browser once:

```bash
pnpm --filter @jarl-ui/playground exec playwright install chromium
```
