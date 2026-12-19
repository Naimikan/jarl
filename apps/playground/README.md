# Playground

Storybook for trying `@jarl/react` components with `@jarl/theme` while developing them. It is private and
not published; the documentation for users is the website (`apps/website`).

```bash
pnpm devbuild                              # from the repository root
pnpm --filter @jarl/playground storybook   # http://localhost:6006
```

Stories live in `src/stories`, one file per component.
