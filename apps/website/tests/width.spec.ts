import { expect, type Page, test } from '@playwright/test';

import { findOverflow } from './checks';
import { openHomeMode, openPage, PAGES, pageName } from './pages';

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

/** The size of text in the browser's settings, which the `rem` of the media queries follow too. */
const setTextSize = async (page: Page, percent: number) => {
  const session = await page.context().newCDPSession(page);

  await session.send('Page.enable');
  await session.send('Page.setFontSizes', {
    fontSizes: {
      fixed: Math.round((13 * percent) / 100),
      standard: Math.round((16 * percent) / 100),
    },
  });
};

/** The links and buttons of the site's own interface that something cuts at its side, or covers. */
const findUnreachable = () => {
  const style = document.createElement('style');
  // The version of the docs lets the pointer through, and would cover them unnoticed.
  style.textContent = '* { pointer-events: auto !important; }';
  document.head.append(style);

  const names = [...document.querySelectorAll('.header :is(a, button), .example__toolbar button')]
    .filter((element) => element.checkVisibility() && element.getBoundingClientRect().width > 1)
    .filter((element) => {
      // Only the window: `scrollIntoView` would also scroll what cuts the element, and show it.
      window.scrollBy({
        behavior: 'instant',
        top: element.getBoundingClientRect().top - window.innerHeight / 2,
      });
      const { height, left, top, width } = element.getBoundingClientRect();

      return ![left + 4, left + width - 4].every((x) =>
        element.contains(document.elementFromPoint(x, top + height / 2)),
      );
    })
    .map((element) => element.getAttribute('aria-label') ?? element.textContent);

  style.remove();
  return names;
};

/** The controls, the icons and the texts of the page that a box cuts at its sides, with no way to scroll to them. */
const findCut = () => {
  const cutter = (element: Element) => {
    for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
      const { overflowX, textOverflow } = getComputedStyle(box);

      if (/auto|scroll/.test(overflowX) || textOverflow === 'ellipsis') {
        return null;
      }
      if (overflowX !== 'visible') {
        return box;
      }
    }
    return null;
  };
  const hasText = (element: Element) =>
    [...element.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim(),
    );

  return [...document.querySelectorAll('main *')]
    .filter(
      (element) => element.matches('a, button, input, select, svg, textarea') || hasText(element),
    )
    .filter((element) => element.checkVisibility() && element.getBoundingClientRect().width > 1)
    .flatMap((element) => {
      const box = cutter(element);
      const inner = element.getBoundingClientRect();
      const outer = box?.getBoundingClientRect();

      return box &&
        outer &&
        outer.width > 1 &&
        (inner.left < outer.left - 1 || inner.right > outer.right + 1)
        ? [
            `${element.localName}.${element.getAttribute('class')} "${element.textContent?.slice(0, 20)}" in .${box.className}`,
          ]
        : [];
    });
};

for (const [width, percent] of [
  [320, 150],
  [320, 200],
  [412, 200],
] as const) {
  test.describe(`${width}px, with the text at ${percent}%`, () => {
    test.use({ viewport: { height: 800, width } });

    for (const path of PAGES) {
      test(`${pageName(path)} does not scroll sideways, nor cuts a button`, async ({ page }) => {
        await setTextSize(page, percent);
        await openPage(page, path);
        await page.evaluate(() => document.fonts.ready);

        expect(await page.evaluate(findOverflow)).toEqual([]);
        expect(await page.evaluate(findUnreachable)).toEqual([]);
        expect(await page.evaluate(findCut)).toEqual([]);
      });
    }
  });
}

for (const mode of ['Theme', 'No CSS', 'Your CSS']) {
  test(`the number of the home shows whole with "${mode}" and large text`, async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 320 });
    await setTextSize(page, 200);
    await openHomeMode(page, mode);

    const { cut, room } = await page
      .locator('.style-demo__item[data-selected] .jarl-input-group')
      .evaluate((group) => {
        const field = group.querySelector('input') as HTMLInputElement;
        const { fontSize, paddingLeft, paddingRight } = getComputedStyle(field);
        const { left, right } = group.getBoundingClientRect();
        const padding = Number.parseFloat(paddingLeft) + Number.parseFloat(paddingRight);

        return {
          cut: [...group.querySelectorAll('button')]
            .map((button) => button.getBoundingClientRect())
            .filter((button) => button.left < left - 1 || button.right > right + 1).length,
          // In digits, which are narrower than this.
          room: (field.clientWidth - padding) / (Number.parseFloat(fontSize) * 0.65),
        };
      });

    expect(cut).toBe(0);
    expect(room).toBeGreaterThan(2);
  });
}

test('the header is a line of icons, one after another, with large text', async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 304 });
  await setTextSize(page, 200);
  await openPage(page, 'docs/components/button/');

  const boxes = await page.locator('.header').evaluate((header) =>
    [...header.querySelectorAll('a, button')]
      .filter((element) => element.checkVisibility())
      .map((element) => element.getBoundingClientRect())
      .map(({ height, left, right, top }) => ({ left, middle: top + height / 2, right })),
  );

  expect(boxes).toHaveLength(5);
  for (const [index, { left, middle }] of boxes.entries()) {
    expect(Math.abs(middle - (boxes[0]?.middle ?? 0))).toBeLessThanOrEqual(1);
    expect(left).toBeGreaterThanOrEqual(boxes[index - 1]?.right ?? 0);
  }
  // As high as the default one: it is always on the screen.
  expect((await page.locator('.header').boundingBox())?.height).toBe(64);

  // The version of the docs does not fit there.
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(
    page
      .getByRole('navigation', { name: 'Documentation' })
      .getByRole('link', { name: /^Docs for/ }),
  ).toBeVisible();
});
