import { expect, test } from '@playwright/test';

import { openPage, PAGES } from './pages';

// The README of version 0.1.0 on npm links to the first one.
for (const [from, to, heading] of [
  ['#browser-support', 'project-status/#browser-support', 'Browser support'],
  [
    '#what-the-components-leave-out',
    'styling/#coming-from-another-library',
    'Coming from another library',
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

test.describe('an address cut short', () => {
  const folders = new Set(
    PAGES.filter((path) => path.startsWith('docs/')).flatMap((path) => {
      const parts = path.split('/').slice(0, -2);

      return parts.map((_, index) => `${parts.slice(0, index + 1).join('/')}/`);
    }),
  );

  for (const folder of folders) {
    const target = PAGES.find((path) => path === folder) ?? PAGES.find((p) => p.startsWith(folder));

    test(`${folder} goes to ${target}`, async ({ page }) => {
      await openPage(page, folder);

      await expect(page).toHaveURL(new RegExp(`/jarl/${target}$`));
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    });
  }
});
