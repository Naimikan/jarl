import { expect, type Page, test } from '@playwright/test';

import { findOverflow } from './checks';
import { openPage, PAGES, pageName } from './pages';

for (const width of [320, 375, 1280]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { height: 800, width } });

    for (const path of PAGES) {
      test(`${pageName(path)} does not scroll sideways`, async ({ page }) => {
        await openPage(page, path);
        await page.evaluate(() => document.fonts.ready);

        expect(await page.evaluate(findOverflow)).toEqual([]);
      });
    }
  });
}

/** Twice the size of text in the browser's settings, which the `rem` of the media queries follow too. */
const doubleText = async (page: Page) => {
  const session = await page.context().newCDPSession(page);

  await session.send('Page.enable');
  await session.send('Page.setFontSizes', { fontSizes: { fixed: 26, standard: 32 } });
};

/** The links and buttons of the page's own interface that something cuts at its side, or covers. */
const findUnreachable = () =>
  [...document.querySelectorAll('.header :is(a, button), .example__toolbar button')]
    .filter((element) => element.checkVisibility() && element.getBoundingClientRect().width > 1)
    .filter((element) => {
      element.scrollIntoView({ block: 'center' });
      const { height, left, top, width } = element.getBoundingClientRect();

      return ![left + 4, left + width - 4].every((x) =>
        element.contains(document.elementFromPoint(x, top + height / 2)),
      );
    })
    .map((element) => element.getAttribute('aria-label') ?? element.textContent);

for (const width of [320, 412]) {
  test.describe(`${width}px, with the text at 200%`, () => {
    test.use({ viewport: { height: 800, width } });

    for (const path of PAGES) {
      test(`${pageName(path)} does not scroll sideways, nor cuts a button`, async ({ page }) => {
        await doubleText(page);
        await openPage(page, path);
        await page.evaluate(() => document.fonts.ready);

        expect(await page.evaluate(findOverflow)).toEqual([]);
        expect(await page.evaluate(findUnreachable)).toEqual([]);
      });
    }
  });
}
