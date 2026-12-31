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

// A component that Jarl does not have: the page says what to use, before any other result.
for (const query of [
  'select dropdown',
  'select',
  'dropdown',
  'accordion',
  'tabs',
  'menu',
  'Popover',
  'select?',
  'toast',
  'snackbar',
  'combobox',
  'slider',
]) {
  test(`a search for "${query}" starts with what is not in Jarl`, async ({ page }) => {
    await openPage(page, '');
    const options = await searchFor(page, query);

    await expect(options.first()).toHaveText(/^Components › Not in Jarl yet/);
  });
}

// The API section of a component has the name of its page.
for (const query of ['button', 'nested dialog', 'checkbox indeterminate']) {
  test(`a search for "${query}" has no two results to the same place`, async ({ page }) => {
    await openPage(page, '');
    const options = await searchFor(page, query);
    const links = await options.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('href')),
    );

    expect(links).toEqual([...new Set(links)]);
  });
}

// The section that answers can be far down its page, after others that only mention the words.
for (const [query, section, position] of [
  ['form library', 'Form libraries', 1],
  ['react hook form', 'Form libraries', 3],
  ['dark mode', 'Light and dark mode', 1],
  ['server components', 'Server Components', 1],
] as const) {
  test(`a search for "${query}" finds the section "${section}"`, async ({ page }) => {
    await openPage(page, '');
    const options = await searchFor(page, query);
    const titles = await options.allTextContents();

    expect(
      titles.slice(0, position).filter((title) => title.includes(`› ${section}`)),
    ).toHaveLength(1);
  });
}

// A key, an example of Checkbox and a state: they only share a word, or the start of one, with those components.
for (const query of ['arrow keys', 'tab', 'tab key', 'select all', 'selected']) {
  test(`a search for "${query}" does not start with what is not in Jarl`, async ({ page }) => {
    await openPage(page, '');
    const options = await searchFor(page, query);

    await expect(options.first()).not.toHaveText(/Not in Jarl yet/);
  });
}

test('the number of results is announced with what they are for', async ({ page }) => {
  await openPage(page, '');
  await searchFor(page, 'dropdown');
  const status = page.getByRole('dialog').getByRole('status');
  await expect(status).toHaveText('1 result for “dropdown”.');

  await page.getByRole('combobox', { name: 'Search docs' }).fill('tabs');
  await expect(status).toHaveText(/^\d+ results for “tabs”\.$/);
});

test('the Components page is in the group of its section', async ({ page }) => {
  await openPage(page, '');
  await searchFor(page, 'components');

  const group = page.getByRole('group', { exact: true, name: 'Components' });
  await expect(group.locator('a[href$="/docs/components/"]')).toBeVisible();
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

test('the first result shows the name of its group when it is active again', async ({ page }) => {
  await openPage(page, '');
  await searchFor(page, 'button');

  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowDown');

  await expect(page.locator('.search__group-label').first()).toBeInViewport({ ratio: 0.99 });
});

test('a new search shows its first result, after the arrows went down the last one', async ({
  page,
}) => {
  await openPage(page, '');
  const options = await searchFor(page, 'button');
  const field = page.getByRole('combobox', { name: 'Search docs' });

  for (let step = 0; step < 12; step++) {
    await page.keyboard.press('ArrowDown');
  }
  await expect(options.nth(12)).toHaveAttribute('aria-selected', 'true');
  await field.press('Backspace');

  await expect(field).toHaveValue('butto');
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await expect(options.first()).toBeInViewport({ ratio: 0.99 });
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

test('the focus stays in the field after a result opens in a new tab', async ({
  context,
  page,
}) => {
  await openPage(page, '');
  const options = await searchFor(page, 'button');
  const field = page.getByRole('combobox', { name: 'Search docs' });

  for (const click of [{ modifiers: ['ControlOrMeta' as const] }, { button: 'middle' as const }]) {
    const newTab = context.waitForEvent('page');
    await options.nth(1).click(click);
    await (await newTab).close();

    await expect(field).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(options.nth(2)).toHaveAttribute('aria-selected', 'true');
  }
});

test('a result can be dragged as a link', async ({ page }) => {
  await openPage(page, '');
  const options = await searchFor(page, 'button');
  await page.evaluate(() => {
    document.addEventListener('dragstart', (event) => {
      document.body.dataset.dragged = event.dataTransfer?.getData('text/uri-list');
    });
  });

  await options.nth(1).dragTo(page.locator('.search__footer'));

  const href = await options.nth(1).evaluate((link: HTMLAnchorElement) => link.href);
  await expect(page.locator('body')).toHaveAttribute('data-dragged', href);
  await expect(page.getByRole('combobox', { name: 'Search docs' })).toBeFocused();
});

test('says that the search did not load, and runs it once it does', async ({ page }) => {
  const index = '**/_pagefind/pagefind.js';
  await page.route(index, (route) => route.abort());
  await openPage(page, '');

  const trigger = page.getByRole('banner').getByRole('button', { name: 'Search docs' });
  const dialog = page.getByRole('dialog');
  const status = dialog.getByRole('status');
  await trigger.click();
  await expect(status).toContainText('Reload the page');
  await expect(dialog).not.toContainText('production build');

  await page.getByRole('combobox', { name: 'Search docs' }).fill('button');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  // A second failure is announced only if the message leaves the live region and comes back.
  await page.evaluate(() => {
    const region = document.querySelector('.search [role="status"]') as HTMLElement;
    new MutationObserver(() => {
      region.dataset.texts = `${region.dataset.texts ?? ''}|${region.textContent?.slice(0, 10)}`;
    }).observe(region, { characterData: true, childList: true, subtree: true });
  });
  await trigger.click();
  await expect(status).toHaveAttribute('data-texts', '||The search');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.unroute(index);
  await trigger.click();
  await expect(page.getByRole('option').first()).toBeVisible();
  await expect(status).toContainText('results');
});

test('an arrow with a modifier edits the text, and does not move in the results', async ({
  page,
}) => {
  await openPage(page, '');
  await searchFor(page, 'button');
  const active = page.locator('.search__option[aria-selected="true"]');
  const first = await active.getAttribute('id');

  await page.keyboard.press('Shift+ArrowUp');
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('button');
  expect(await active.getAttribute('id')).toBe(first);

  await page.keyboard.press('ArrowDown');
  expect(await active.getAttribute('id')).not.toBe(first);
});
