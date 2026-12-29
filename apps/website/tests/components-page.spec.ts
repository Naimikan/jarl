import { expect, test } from '@playwright/test';

import { openPage, PAGES, pageName } from './pages';

const OVERVIEW = 'docs/components/';
const COMPONENT_PAGES = PAGES.filter((path) => /^docs\/components\/./.test(path));

test('has a card for every component', async ({ page }) => {
  await openPage(page, OVERVIEW);

  const links = page.getByRole('main').locator('.component-card__link');
  const paths = await links.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('href')),
  );

  expect(paths.sort()).toEqual(COMPONENT_PAGES.map((path) => `/jarl/${path}`).sort());
});

test('the previews are not in the tab order', async ({ page }) => {
  await openPage(page, OVERVIEW);
  const cards = page.locator('.component-card__link');

  await cards.first().focus();

  for (const card of (await cards.all()).slice(1)) {
    await page.keyboard.press('Tab');
    await expect(card).toBeFocused();
  }
});

test('the whole card is seen when its link gets the focus', async ({ page }) => {
  await page.setViewportSize({ height: 600, width: 1280 });
  await openPage(page, OVERVIEW);
  const cards = page.locator('.component-card');
  const count = await cards.count();
  const headerBottom = await page
    .getByRole('banner')
    .evaluate((header) => header.getBoundingClientRect().bottom);

  const expectSeen = async (index: number) => {
    const card = cards.nth(index);
    await expect(card.getByRole('link')).toBeFocused();
    const { bottom, top } = await card.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { bottom: rect.bottom, top: rect.top };
    });
    expect(top, `top of card ${index}`).toBeGreaterThanOrEqual(headerBottom);
    expect(bottom, `bottom of card ${index}`).toBeLessThanOrEqual(600);
  };

  await cards.first().getByRole('link').focus();
  for (let index = 1; index < count; index++) {
    await page.keyboard.press('Tab');
    await expectSeen(index);
  }
  for (let index = count - 2; index >= 0; index--) {
    await page.keyboard.press('Shift+Tab');
    await expectSeen(index);
  }
});

test('a press on a preview opens the page of its component', async ({ page }) => {
  await openPage(page, OVERVIEW);
  const button = page.locator('.component-card__preview button').first();
  const box = await button.boundingBox();

  await page.mouse.click((box?.x ?? 0) + 5, (box?.y ?? 0) + 5);

  await expect(page).toHaveURL(/\/docs\/components\/button\/$/);
});

// The text spacing of WCAG 1.4.12, which may not cut anything.
const TEXT_SPACING = `* {
  letter-spacing: 0.12em !important;
  line-height: 1.5 !important;
  word-spacing: 0.16em !important;
}`;

for (const [spacing, css] of Object.entries({ usual: '* {}', wide: TEXT_SPACING })) {
  test(`every preview fits in its card with the ${spacing} text spacing`, async ({ page }) => {
    for (const width of [320, 740, 768, 1280]) {
      await page.setViewportSize({ height: 800, width });
      await openPage(page, OVERVIEW);
      await page.addStyleTag({ content: css });

      // The preview, and what scrolls inside it, such as the dialog.
      const cut = await page
        .locator('.component-card__preview, .component-card__preview *')
        .evaluateAll((elements) =>
          elements
            .filter(
              (element) =>
                getComputedStyle(element).overflow !== 'visible' ||
                element.classList.contains('component-card__preview'),
            )
            .filter(
              ({ clientHeight, clientWidth, scrollHeight, scrollWidth }) =>
                scrollWidth > clientWidth || scrollHeight > clientHeight,
            )
            .map((element) => `${element.className}: ${element.textContent}`),
        );

      expect(cut, `${width}px`).toEqual([]);
    }
  });
}

for (const path of PAGES) {
  const isComponent = COMPONENT_PAGES.includes(path);

  test(`${pageName(path)} has ${isComponent ? 'a' : 'no'} breadcrumb`, async ({ page }) => {
    await openPage(page, path);
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });

    if (!isComponent) {
      await expect(breadcrumb).toHaveCount(0);
      return;
    }

    const title = await page.getByRole('heading', { level: 1 }).textContent();
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(title ?? '');
    await expect(breadcrumb.getByRole('listitem')).toHaveText(['Docs', 'Components', title ?? '']);

    await expect(breadcrumb.getByRole('link', { name: 'Docs' })).toHaveAttribute(
      'href',
      '/jarl/docs/get-started/quick-start/',
    );

    const link = breadcrumb.getByRole('link', { name: 'Components' });
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(24);
    await link.click();
    await expect(page).toHaveURL(/\/docs\/components\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toBeVisible();
  });
}
