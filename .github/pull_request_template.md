<!-- What this PR changes and why. Link the issue it closes, if any: "Closes #123". -->

## Checklist

- [ ] A changeset (`pnpm changeset`), starting with the component (`Button: ...`), or none because no
      published package changes
- [ ] Breaking changes called out above (removed or renamed props, `jarl-*` classes or `data-*`
      attributes)
- [ ] For a bug fix: a test that fails without it, or why no test can see the bug and how it was checked
- [ ] For a component: the checklist in [CONVENTIONS.md](../packages/react/CONVENTIONS.md#checklist-for-a-component-pr)
      (keyboard and axe tests, styles in `@jarl-ui/theme`, docs page)
- [ ] `pnpm lint`, `pnpm typecheck` and `pnpm test` pass
