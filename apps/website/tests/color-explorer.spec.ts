import { expect, type Locator, type Page, test } from '@playwright/test';

import { expectNoViolations, findOverflow, TEXT_SPACING } from './checks';
import { openPage } from './pages';

const getCell = (page: Page, name: string) =>
  page.getByRole('gridcell', { name: new RegExp(`^${name}(,|$)`) });

const openExplorer = async (page: Page) => {
  await openPage(page, 'docs/theme/');

  return page.locator('.color-explorer');
};

/** Reads each color as the page paints it: its size and its contrast with the background. */
const readCells = (explorer: Locator) =>
  explorer.evaluate((element) => {
    const luminance = (color: string) => {
      const [red = 0, green = 0, blue = 0] = (color.match(/[\d.]+/g) ?? []).map((value) => {
        const channel = Number(value) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    const background = luminance(getComputedStyle(element).backgroundColor);

    return [...element.querySelectorAll('[role="gridcell"][aria-selected="false"]')].map((cell) => {
      const swatch = cell.querySelector('.color-explorer__swatch') as HTMLElement;
      const own = luminance(getComputedStyle(swatch).backgroundColor);

      return {
        label: cell.getAttribute('aria-label') ?? '',
        ratio: (Math.max(own, background) + 0.05) / (Math.min(own, background) + 0.05),
        size: swatch.offsetWidth / (cell as HTMLElement).offsetWidth,
      };
    });
  });

/** Selects every color. */
const expectNothingMoves = async (page: Page, explorer: Locator) => {
  const places = await explorer.evaluate(async (element) => {
    const found = new Set<string>();

    for (const cell of element.querySelectorAll<HTMLElement>('[role="gridcell"]')) {
      cell.click();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const grid = element.querySelector<HTMLElement>('[role="grid"]');
      const out = [...element.querySelectorAll('*:not(.visually-hidden)')].some(
        (each) => each.getBoundingClientRect().right > element.getBoundingClientRect().right,
      );
      found.add(`${grid?.offsetTop} ${(element as HTMLElement).offsetHeight} ${out}`);
    }

    return [...found];
  });

  expect(places).toHaveLength(1);
  expect(places[0]).toMatch(/false$/);
  expect(await page.evaluate(findOverflow)).toEqual([]);
};

// `red-500` with `blue-50` and `green-50`, and `yellow-400` with `blue-700`, are just under a limit.
for (const name of ['blue-600', 'red-500', 'yellow-400', 'blue-50', 'white', 'black']) {
  test(`the size and the name of each color say its contrast on ${name}`, async ({ page }) => {
    const explorer = await openExplorer(page);
    await getCell(page, name).click();
    await expect(getCell(page, name)).toHaveAttribute('aria-selected', 'true');
    await expect(explorer.locator('.color-explorer__name')).toHaveText(name);

    const cells = await readCells(explorer);
    expect(cells).toHaveLength(100);

    const wrong = cells.filter(({ label, ratio, size }) => {
      const [, shown = '', use = ''] = label.match(/, ([\d.]+) to 1, (.+)$/) ?? [];
      const expected = ratio >= 4.5 ? 'text' : ratio >= 3 ? 'large text, icons' : 'not for text';
      const hasSize =
        ratio >= 4.5 ? size > 0.9 : ratio >= 3 ? size > 0.4 && size < 0.6 : size < 0.4;
      // Never rounded up to a limit that it does not reach.
      const isCut = Number(shown) <= ratio && ratio - Number(shown) < 0.0101;

      return use !== expected || !hasSize || !isCut;
    });

    expect(wrong).toEqual([]);
  });
}

test('with the keyboard, it is one Tab stop and the focus stays in view', async ({ page }) => {
  await openExplorer(page);
  await getCell(page, 'blue-600').focus();
  await expect(page.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1);

  const moves = [
    ['ArrowRight', 'blue-700'],
    ['ArrowDown', 'cyan-700'],
    ['Home', 'cyan-50'],
    ['ArrowLeft', 'cyan-50'],
    ['ArrowUp', 'blue-50'],
    ['ArrowUp', 'gray-50'],
    ['ArrowUp', 'white'],
    ['ArrowUp', 'white'],
    ['End', 'black'],
    ['ArrowDown', 'gray-950'],
    ['Alt+ArrowLeft', 'gray-950'],
    ['Control+ArrowLeft', 'gray-950'],
  ] as const;

  for (const [key, name] of moves) {
    await page.keyboard.press(key);
    await expect(getCell(page, name), key).toBeFocused();
  }

  // Moving does not select.
  await expect(getCell(page, 'blue-600')).toHaveAttribute('aria-selected', 'true');

  for (const [key, name] of [
    ['Enter', 'gray-900'],
    ['Space', 'gray-800'],
  ] as const) {
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press(key);
    await expect(getCell(page, name)).toHaveAttribute('aria-selected', 'true');
    await expect(getCell(page, name)).toBeFocused();
    await expect(getCell(page, name)).toBeInViewport();
    await expect(page.getByRole('status').filter({ hasText: `${name} is` })).toHaveCount(1);
  }

  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { exact: true, name: 'Copy var(--jarl-palette-gray-800)' }),
  ).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(getCell(page, 'gray-800')).toBeFocused();
});

test('it shows the contrast of the color under the pointer', async ({ page }) => {
  const explorer = await openExplorer(page);
  const third = explorer.locator('.color-explorer__pair').nth(2);
  const before = await third.innerText();

  await getCell(page, 'green-300').hover();
  await expect(third).toContainText('green-300');
  await getCell(page, 'white').hover();
  await expect(explorer.locator('[data-pointed]')).toContainText('white');
  await page.mouse.move(0, 0);
  await expect(explorer.locator('[data-pointed]')).toHaveCount(0);
  expect(await third.innerText()).toBe(before);
});

test('with the keyboard, it shows the contrast of the focused color, wherever the pointer is', async ({
  page,
}) => {
  // Low enough for the page to scroll under a pointer that does not move.
  await page.setViewportSize({ height: 360, width: 1280 });
  const explorer = await openExplorer(page);
  const pointed = explorer.locator('[data-pointed]');

  await getCell(page, 'blue-600').focus();
  await getCell(page, 'orange-300').hover();
  await page.keyboard.press('ArrowRight');

  for (const name of ['cyan-700', 'red-700', 'orange-700', 'green-700', 'purple-700']) {
    await page.keyboard.press('ArrowDown');
    await expect(getCell(page, name)).toBeFocused();
    await expect(pointed).toContainText(name);
  }

  // The move that Safari sends when the page scrolls, from where the pointer already was.
  const { x, y } = await getCell(page, 'purple-300').evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
  });
  await page.mouse.move(x, y);
  await expect(pointed).toContainText('purple-300');
  await page.keyboard.press('ArrowRight');
  await getCell(page, 'pink-300').dispatchEvent('pointermove', {
    clientX: x,
    clientY: y,
    pointerType: 'mouse',
  });
  await expect(pointed).toContainText('purple-800');

  await page.mouse.move(0, 0);
  await expect(pointed).toContainText('purple-800');
});

test('with a mouse, the color before is not compared', async ({ page }) => {
  const explorer = await openExplorer(page);
  const pointed = explorer.locator('[data-pointed]');
  // The pointer is still over it.
  await getCell(page, 'white').click();
  await expect(explorer.locator('.color-explorer__name')).toHaveText('white');
  await expect(pointed).toHaveText(/^white/);

  await getCell(page, 'pink-300').click();
  await page.mouse.move(0, 0);

  await expect(explorer.locator('.color-explorer__name')).toHaveText('pink-300');
  await expect(pointed).toHaveCount(0);
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { height: 844, width: 390 } });

  test('a tap shows the contrast with the color before', async ({ page }) => {
    const explorer = await openExplorer(page);
    const pointed = explorer.locator('[data-pointed]');
    const third = explorer.locator('.color-explorer__pair').nth(2);

    // An example, as with a mouse.
    await expect(third).toBeVisible();
    await expect(pointed).toHaveCount(0);

    await getCell(page, 'yellow-300').tap();
    await expect(third).toHaveText('blue-6003.43:1Large text, icons');
    await expect(pointed).toHaveText(/^blue-600/);
    await expect(page.getByRole('status').filter({ hasText: 'yellow-300 is' })).toContainText(
      'blue-600 3.43 to 1.',
    );

    // The same one again changes nothing.
    await getCell(page, 'yellow-300').tap();
    await expect(pointed).toHaveText(/^blue-600/);

    // `white` already has its line.
    await getCell(page, 'white').tap();
    await getCell(page, 'gray-950').tap();
    await expect(pointed).toHaveText(/^white/);
    await expect(third).not.toHaveText(/^white/);
  });

  test('the name and the contrasts stay in view over the whole grid', async ({ page }) => {
    const explorer = await openExplorer(page);

    for (const name of ['yellow-300', 'gray-50', 'yellow-950']) {
      await getCell(page, name).tap();
      await expect(explorer.locator('.color-explorer__name')).toHaveText(name);

      for (const part of ['.color-explorer__name', '.color-explorer__pair:nth-child(3)']) {
        const isOnTop = await explorer.locator(part).evaluate((element) => {
          const { bottom, left, top } = element.getBoundingClientRect();

          return [top + 2, bottom - 2].every((y) =>
            element.contains(document.elementFromPoint(left + 4, y)),
          );
        });
        expect(isOnTop, `${part} of ${name}`).toBe(true);
      }
    }
  });

  test('the header does not cover the color with the focus', async ({ page }) => {
    // Low enough for the arrows to scroll the page.
    await page.setViewportSize({ height: 640, width: 390 });
    const explorer = await openExplorer(page);
    await getCell(page, 'yellow-300').tap();
    await getCell(page, 'yellow-300').evaluate((element) =>
      element.scrollIntoView({ behavior: 'instant', block: 'end' }),
    );

    for (let row = 0; row < 9; row++) {
      await page.keyboard.press('ArrowUp');

      // The page scrolls smoothly.
      await expect
        .poll(() =>
          explorer.evaluate((element) => {
            const header = element.querySelector('.color-explorer__header') as Element;
            const { top } = (document.activeElement as Element).getBoundingClientRect();

            return Math.round(top - header.getBoundingClientRect().bottom);
          }),
        )
        // The ring is 4px around the color.
        .toBeGreaterThanOrEqual(4);
    }

    await expect(getCell(page, 'white')).toBeFocused();
  });

  test('the header does not cover a copy button with the focus', async ({ page }) => {
    const explorer = await openExplorer(page);
    const copy = explorer.getByRole('button', { name: /^Copy palette/ });
    await copy.focus();
    await page.keyboard.press('Tab');
    // Where the header is, and the page does not know it.
    await copy.evaluate((element) =>
      window.scrollBy({ behavior: 'instant', top: element.getBoundingClientRect().top - 150 }),
    );
    await page.keyboard.press('Shift+Tab');

    await expect(copy).toBeFocused();
    await expect
      .poll(() =>
        copy.evaluate((element) => {
          const { left, top } = element.getBoundingClientRect();

          return element.contains(document.elementFromPoint(left + 10, top + 4));
        }),
      )
      .toBe(true);
  });

  test('it has no accessibility violations after a tap', async ({ page }) => {
    await openExplorer(page);
    await getCell(page, 'purple-500').tap();
    await expectNoViolations(page);
  });

  // It would cover almost half of the screen.
  for (const [place, width, height] of [
    ['in landscape', 844, 390],
    ['in landscape on a small phone', 667, 375],
    // For a media query in `rem`, a phone with the text at 200%.
    ['on a low screen', 390, 450],
    ['with large text', 206, 600],
  ] as const) {
    test(`${place}, the header scrolls with the page`, async ({ page }) => {
      await page.setViewportSize({ height, width });
      const explorer = await openExplorer(page);
      await getCell(page, 'yellow-300').tap();

      await expect(explorer.locator('.color-explorer__header')).not.toBeInViewport();
      await expect(explorer.locator('.color-explorer__pair').nth(2)).toHaveText(/^blue-600/);
    });
  }

  for (const width of [320, 375, 768]) {
    test(`nothing moves when the color changes, at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ height: 800, width });
      await expectNothingMoves(page, await openExplorer(page));
    });
  }
});

for (const width of [320, 375, 768, 1280]) {
  test(`the contrasts stay in their place under the pointer, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ height: 1200, width });
    const explorer = await openExplorer(page);
    const readPlaces = () =>
      explorer.locator('.color-explorer__pairs').evaluate((element) =>
        [...element.querySelectorAll('.color-explorer__ratio, .color-explorer__use')]
          .map((each) => {
            const { left, top } = each.getBoundingClientRect();
            return `${Math.round(left)} ${Math.round(top - element.getBoundingClientRect().top)}`;
          })
          .join(),
      );
    const places = new Set<string>();

    // The shortest and the longest names and uses.
    for (const name of ['red-50', 'orange-300', 'orange-950', 'purple-950', 'purple-300']) {
      await getCell(page, name).hover();
      await expect(explorer.locator('[data-pointed]')).toContainText(name);
      places.add(await readPlaces());
    }

    expect([...places]).toHaveLength(1);
  });
}

for (const width of [320, 375, 768, 1280]) {
  test(`nothing moves when the color changes, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ height: 800, width });
    const explorer = await openExplorer(page);

    await expectNothingMoves(page, explorer);
  });
}

for (const width of [320, 360, 390]) {
  test(`it fits in ${width}px with the text spacing of a reader`, async ({ page }) => {
    await page.setViewportSize({ height: 800, width });
    const explorer = await openExplorer(page);
    await page.addStyleTag({ content: TEXT_SPACING });

    // `red-500` has the longest use, "Large text, icons".
    for (const name of ['yellow-700', 'red-500']) {
      await getCell(page, name).click();
      expect(await page.evaluate(findOverflow)).toEqual([]);

      const out = await explorer.evaluate((element) => {
        const { right } = element.getBoundingClientRect();

        // The text, which can be wider than the box of its element.
        return [
          ...element.querySelectorAll('.color-explorer__header dd, .color-explorer__header p'),
        ]
          .filter((each) => {
            const range = document.createRange();
            range.selectNodeContents(each);
            return range.getBoundingClientRect().right > right;
          })
          .map((each) => each.textContent);
      });
      expect(out, name).toEqual([]);
    }
  });
}

test('the columns of white and black are the ones they are over', async ({ page }) => {
  await openExplorer(page);

  for (const [base, shade] of [
    ['white', 'gray-50'],
    ['black', 'gray-950'],
  ] as const) {
    const column = await getCell(page, shade).getAttribute('aria-colindex');
    await expect(getCell(page, base)).toHaveAttribute('aria-colindex', column ?? '');
  }
});

test.describe('forced colors', () => {
  test.use({ contextOptions: { forcedColors: 'active', reducedMotion: 'reduce' } });

  test('the text, the edges and the focus ring can be seen on every color', async ({ page }) => {
    const explorer = await openExplorer(page);
    // With a key, so the focus is visible.
    await getCell(page, 'blue-600').focus();
    await page.keyboard.press('ArrowRight');

    const problems = await explorer.evaluate(async (element) => {
      const context = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
      const luminance = (color: string) => {
        if (!context) {
          throw new Error('No 2D context');
        }
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [red = 0, green = 0, blue = 0] = [...context.getImageData(0, 0, 1, 1).data].map(
          (value) => {
            const channel = value / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          },
        );
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      };
      const found: string[] = [];
      const cells = [...element.querySelectorAll<HTMLElement>('[role="gridcell"]')];

      for (const cell of cells) {
        cell.click();
        await new Promise((resolve) => requestAnimationFrame(resolve));

        const background = luminance(getComputedStyle(element).backgroundColor);
        const check = (part: string, color: string, limit: number) => {
          const own = luminance(color);
          const ratio = (Math.max(own, background) + 0.05) / (Math.min(own, background) + 0.05);
          if (ratio < limit) {
            found.push(`${part} on ${cell.getAttribute('aria-label')}: ${ratio.toFixed(2)}`);
          }
        };
        const dot = element.querySelector(
          '[data-use="none"][aria-selected="false"] > .color-explorer__swatch',
        ) as Element;

        check('text', getComputedStyle(element).color, 4.5);
        check('ring', getComputedStyle(document.activeElement as Element).outlineColor, 3);
        check('edge', getComputedStyle(dot).boxShadow.replace(/ 0px 0px.*$/, ''), 3);
      }

      return cells.length === 101 ? found : [`${cells.length} colors`];
    });

    expect(problems).toEqual([]);
  });
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    // The two shades that `white` and `black` read worst on, and the ends.
    for (const name of ['purple-500', 'yellow-400', 'gray-950', 'yellow-50']) {
      test(`it has no accessibility violations on ${name}`, async ({ page }) => {
        await openExplorer(page);
        await getCell(page, name).click();
        await expectNoViolations(page);
      });
    }
  });
}
