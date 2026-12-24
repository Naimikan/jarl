import { expect, test } from '@playwright/test';

import { openPage, PAGES, pageName } from './pages';

/** When the page scrolls sideways, what sticks out of it. */
const findOverflow = () => {
  const { clientWidth, scrollWidth } = document.documentElement;

  if (scrollWidth <= clientWidth) {
    return [];
  }

  const isClipped = (element: Element) => {
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      if (parent !== document.body && getComputedStyle(parent).overflowX !== 'visible') {
        return true;
      }
    }
    return false;
  };

  const elements = [...document.body.querySelectorAll('*')]
    .filter((element) => element.getBoundingClientRect().right > clientWidth && !isClipped(element))
    .map((element) => `<${element.localName} class="${element.getAttribute('class') ?? ''}">`);

  return [`${scrollWidth - clientWidth}px too wide`, ...elements];
};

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
