import { expect, test } from '@playwright/test';

import { openPage, searchFor } from './pages';

test('each result is one link, in a named group', async ({ page }) => {
  await openPage(page, '');
  const options = await searchFor(page, 'button');

  const results = await options.evaluateAll((elements) =>
    elements.map((element) => ({
      group: element.closest('[role="group"]')?.getAttribute('aria-labelledby'),
      isLink: element.matches('a[href]'),
      links: element.querySelectorAll('a').length,
    })),
  );

  for (const { group, isLink, links } of results) {
    expect({ isLink, links }).toEqual({ isLink: true, links: 0 });
    await expect(page.locator(`[id="${group}"]`)).not.toBeEmpty();
  }
});

test('the arrow keys move through the results and Enter opens one', async ({ page }) => {
  await openPage(page, '');
  const options = await searchFor(page, 'button');
  const field = page.getByRole('combobox', { name: 'Search docs' });
  const expectActive = async (option: typeof field) => {
    await expect(option).toHaveAttribute('aria-selected', 'true');
    await expect(field).toHaveAttribute(
      'aria-activedescendant',
      (await option.getAttribute('id')) ?? '',
    );
    await expect(option).toBeInViewport();
    await expect(field).toBeFocused();
  };

  await expectActive(options.first());
  await page.keyboard.press('ArrowUp');
  await expectActive(options.last());
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expectActive(options.nth(1));

  const href = (await options.nth(1).getAttribute('href')) ?? '';
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(href);
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('the active result is seen whole all the way up', async ({ page }) => {
  await openPage(page, '');
  const options = await searchFor(page, 'button');

  await page.keyboard.press('ArrowUp');

  for (const option of (await options.all()).reverse()) {
    await expect(option).toHaveAttribute('aria-selected', 'true');
    await expect(option).toBeInViewport({ ratio: 0.99 });
    await page.keyboard.press('ArrowUp');
  }
});

test('a click opens a result, and with Control it opens in a new tab', async ({
  context,
  page,
}) => {
  await openPage(page, '');
  const options = await searchFor(page, 'button');
  const start = page.url();
  const href = (await options.nth(1).getAttribute('href')) ?? '';

  const newTab = context.waitForEvent('page');
  await options.nth(1).click({ modifiers: ['ControlOrMeta'] });
  await expect(await newTab).toHaveURL(href);
  expect(page.url()).toBe(start);

  await options.nth(1).click();
  await expect(page).toHaveURL(href);
  await expect(page.getByRole('dialog')).toBeHidden();
});
