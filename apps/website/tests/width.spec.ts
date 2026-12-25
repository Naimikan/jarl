import { expect, test } from '@playwright/test';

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
