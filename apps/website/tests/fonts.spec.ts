import { expect, type Page, test } from '@playwright/test';

import { openPage } from './pages';

const FONTS = '**/*.woff2';

// Text, code and tables: what the fonts would move the most.
const LONG_PAGE = 'docs/components/input-number/';

/** How much what is on the screen has moved with no action of the user: the browser's own score. */
const readShift = (page: Page) =>
  page.evaluate(async () => {
    let total = 0;

    new PerformanceObserver((list) => {
      for (const shift of list.getEntries() as (PerformanceEntry & { value: number })[]) {
        total += shift.value;
      }
    }).observe({ buffered: true, type: 'layout-shift' });
    // Nothing says when the last one was.
    await new Promise((resolve) => setTimeout(resolve, 500));

    return total;
  });

for (const path of ['', LONG_PAGE]) {
  test(`fonts that arrive late do not move the text of ${path || 'the home'}`, async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 412 });
    let arrived = 0;
    await page.route(FONTS, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.continue();
    });
    page.on('requestfinished', (request) => {
      arrived += Number(request.url().endsWith('.woff2'));
    });
    await openPage(page, path);
    await expect.poll(() => arrived).toBeGreaterThan(1);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    expect(await readShift(page)).toBeLessThan(0.01);
  });
}

test('the code has no fallback made from Arial, which is not monospaced', async ({ page }) => {
  await openPage(page, LONG_PAGE);
  const fonts = await page
    .locator('pre code')
    .first()
    .evaluate((code) => getComputedStyle(code).fontFamily);

  expect(fonts).toMatch(/^"IBM Plex Mono", ui-monospace,/);
});

test('every font that is downloaded first is used', async ({ page }) => {
  await openPage(page, LONG_PAGE);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));

  const { preloaded, used } = await page.evaluate(() => {
    const files = [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .filter((rule) => rule instanceof CSSFontFaceRule)
      .map(({ style, parentStyleSheet }) => {
        const url = /url\("?([^")]+)/.exec(style.getPropertyValue('src'))?.[1];

        return {
          face: ['font-family', 'font-weight', 'font-style', 'unicode-range']
            .map((name) => style.getPropertyValue(name).replaceAll('"', ''))
            .join(),
          url: url && new URL(url, parentStyleSheet?.href ?? undefined).href,
        };
      });
    const loaded = new Set(
      [...document.fonts]
        .filter(({ status }) => status === 'loaded')
        .map(({ family, style, unicodeRange, weight }) =>
          [family.replaceAll('"', ''), weight, style, unicodeRange].join(),
        ),
    );

    return {
      preloaded: [
        ...document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="font"]'),
      ].map(({ href }) => href),
      used: files.filter(({ face }) => loaded.has(face)).map(({ url }) => url),
    };
  });

  expect(preloaded.length).toBeGreaterThan(0);
  expect(preloaded.filter((url) => !used.includes(url))).toEqual([]);
});
