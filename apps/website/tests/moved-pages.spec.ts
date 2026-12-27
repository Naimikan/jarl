import { expect, test } from '@playwright/test';

import { openPage } from './pages';

// The README of version 0.1.0 on npm links to the first one.
for (const [from, to, heading] of [
  ['#browser-support', 'project-status/#browser-support', 'Browser support'],
  [
    '#what-the-components-leave-out',
    'styling/#what-the-components-leave-out',
    'What the components leave out',
  ],
  ['#use-the-docs-with-an-ai-agent', 'work-with-ai/', 'Work with AI'],
  ['#load-the-theme', 'quick-start/#load-the-theme', 'Load the theme'],
  ['', 'quick-start/', 'Quick start'],
] as const) {
  test(`the old Installation page${from} goes to ${to}`, async ({ page }) => {
    await openPage(page, `docs/get-started/installation/${from}`);

    await expect(page).toHaveURL(new RegExp(`/docs/get-started/${to}$`));
    await expect(page.getByRole('heading', { name: heading })).toBeInViewport();
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the old Installation page goes to Quick start', async ({ page }) => {
    await openPage(page, 'docs/get-started/installation/');

    await expect(page).toHaveURL(/\/docs\/get-started\/quick-start\/$/);
  });
});
