import { expect, test } from '@playwright/test';

import { openPage, PAGES, pageName } from './pages';

const BUTTON = 'docs/components/button/';

test('a link with an arrow opens in a new tab and leaves the page open', async ({
  context,
  page,
}) => {
  await context.route(/^https:/, (route) => route.fulfill({ body: 'Another site' }));
  await openPage(page, BUTTON);
  const url = page.url();
  const link = page.locator('a.external-link').first();
  // The arrow is hidden from screen readers.
  await expect(link).toHaveAccessibleName(/\S \(opens in a new tab\)$/);

  const [tab] = await Promise.all([context.waitForEvent('page'), link.click()]);

  await expect(tab).toHaveURL((await link.getAttribute('href')) ?? '');
  expect(await tab.evaluate(() => window.opener)).toBeNull();
  expect(page.url()).toBe(url);
});

test('the notice of the new tab is not in the text people copy', async ({ page }) => {
  await openPage(page, BUTTON);
  const link = page.locator('main p a.external-link').first();

  const selected = await link.evaluate((element) => {
    const paragraph = element.closest('p') as HTMLElement;
    getSelection()?.selectAllChildren(paragraph);

    return getSelection()?.toString() ?? '';
  });

  expect(selected.length).toBeGreaterThan(20);
  expect(selected).not.toContain('new tab');
});

test('the icon of the header says it opens a new tab', async ({ page }) => {
  await openPage(page, '');

  await expect(page.locator('header a[target="_blank"]')).toHaveAccessibleName(
    /\(opens in a new tab\)$/,
  );
});

for (const path of PAGES) {
  test(`${pageName(path)} opens a new tab only for the links with an arrow`, async ({ page }) => {
    await openPage(page, path);
    const main = page.locator('main');

    await expect(main.locator('a.external-link:not([target="_blank"])')).toHaveCount(0);
    await expect(main.locator('a[target="_blank"]:not(:has(.external-link__icon))')).toHaveCount(0);
  });
}
