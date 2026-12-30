import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

import { openPage, searchFor } from './pages';

const SAMPLES =
  '[class$="__swatch"], .color-explorer__tab-dot, .color-detail__sample, .color-detail__dot';

interface Point {
  x: number;
  y: number;
}

/** The contrast between the page and the pixel at a point, given the box of `element`. */
const contrastAt = async (
  element: Locator,
  toPoint: (box: Point & { height: number; width: number }) => Point,
) => {
  await element.scrollIntoViewIfNeeded();
  const box = await element.boundingBox();
  if (!box) {
    throw new Error('Not visible');
  }

  const page = element.page();
  const { x, y } = toPoint(box);
  const clip = { height: 1, width: 1, x: Math.floor(x), y: Math.floor(y) };
  const png = await page.screenshot({ clip, scale: 'css' });

  return page.evaluate(async (data) => {
    const context = new OffscreenCanvas(2, 1).getContext('2d');
    if (!context) {
      throw new Error('No 2D context');
    }
    context.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
    context.fillRect(1, 0, 1, 1);
    const image = await fetch(`data:image/png;base64,${data}`).then((response) => response.blob());
    context.drawImage(await createImageBitmap(image), 0, 0);

    const luminance = (x: number) => {
      const [red = 0, green = 0, blue = 0] = [...context.getImageData(x, 0, 1, 1).data].map(
        (value) => {
          const channel = value / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        },
      );
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    const [darker = 0, lighter = 0] = [luminance(0), luminance(1)].sort((a, b) => a - b);

    return (lighter + 0.05) / (darker + 0.05);
  }, png.toString('base64'));
};

/** The same, for the pixel that is `offset` pixels out of the left edge of `element`. */
const contrastNear = (element: Locator, offset: number) =>
  contrastAt(element, ({ height, x, y }) => ({ x: Math.round(x) - offset, y: y + height / 2 }));

const BUTTON_PAGE = 'docs/components/button/';

type Edge = 'bottom' | 'start' | 'underline';

/** Where the site marks one of several elements, and the edge its mark is on in forced colors. */
const MARKS: {
  edge: Edge;
  name: string;
  open?: (page: Page) => Promise<unknown>;
  path: string;
  selected: string;
  /** Left out when the site has no other element to compare with. */
  unselected?: string;
}[] = [
  {
    edge: 'start',
    name: 'the active search result',
    open: (page) => searchFor(page, 'button'),
    path: '',
    selected: '.search__option[aria-selected="true"]',
    unselected: '.search__option[aria-selected="false"]',
  },
  {
    edge: 'bottom',
    name: 'the selected palette',
    path: 'docs/theme/',
    selected: '.color-explorer__tab[aria-selected="true"]',
    unselected: '.color-explorer__tab[aria-selected="false"]',
  },
  {
    edge: 'bottom',
    name: 'the selected tab of an example',
    path: BUTTON_PAGE,
    selected: '.example__tab[aria-selected="true"]',
    unselected: '.example__tab[aria-selected="false"]',
  },
  {
    edge: 'underline',
    name: 'the pressed style of the home demo',
    path: '',
    selected: '.style-switch__option[aria-pressed="true"]',
    unselected: '.style-switch__option[aria-pressed="false"]',
  },
  {
    edge: 'underline',
    name: 'the pressed style of a component demo',
    path: BUTTON_PAGE,
    selected: '.style-switch__option[aria-pressed="true"]',
    unselected: '.style-switch__option[aria-pressed="false"]',
  },
  {
    edge: 'start',
    name: 'the current page in the sidebar',
    path: BUTTON_PAGE,
    selected: '.docs-nav__link[aria-current]',
    unselected: '.docs-nav__link:not([aria-current])',
  },
  {
    edge: 'start',
    name: 'the current section in the table of contents',
    // None before the first one.
    open: (page) => page.evaluate(() => document.getElementById('import')?.scrollIntoView()),
    path: BUTTON_PAGE,
    selected: '.toc .toc__link[aria-current]',
    unselected: '.toc .toc__link:not([aria-current])',
  },
  {
    edge: 'bottom',
    name: 'the current section in the header',
    path: BUTTON_PAGE,
    selected: '.header__nav-link[aria-current]',
  },
];

/** The docs examples with a pressed button: their previews, not the code samples next to them. */
const PRESSED_EXAMPLES = [
  { button: 'Bold', heading: 'Toggle button', path: BUTTON_PAGE },
  { button: 'left', heading: 'Placement', path: 'docs/utilities/anchored/' },
];

/** The third pixel from the edge: past the 1px border of a button and the 2px focus ring some draw inside. */
const markContrast = async (element: Locator, edge: Edge) => {
  if (edge !== 'underline') {
    return contrastAt(element, ({ height, x, y }) =>
      edge === 'start' ? { x: x + 2.5, y: y + height / 2 } : { x: x + 6, y: y + height - 2.5 },
    );
  }

  // Under the first letter, which has nothing below its line. Each font puts the underline a little up or down.
  const contrasts: number[] = [];

  for (const offset of [2.5, 3.5, 4.5, 5.5]) {
    contrasts.push(
      await contrastAt(element, ({ height, x, y }) => ({ x: x + 13, y: y + height - offset })),
    );
  }

  return Math.max(...contrasts);
};

/** Presses the button of each example, whose fill has to tell the two states apart. */
const testPressedExamples = (theme: 'dark' | 'light') => {
  for (const { button, heading, path } of PRESSED_EXAMPLES) {
    test(`the pressed button of the ${heading} example is filled`, async ({ page }) => {
      await openPage(page, path);
      await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
      }, theme);

      const example = page.locator(`h3:has-text("${heading}") ~ .example`).first();
      const toggle = example.getByRole('button', { exact: true, name: button });
      await expect(toggle).toHaveAttribute('aria-pressed', 'false');
      expect(await markContrast(toggle, 'start')).toBeLessThan(1.5);

      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
      expect(await markContrast(toggle, 'start')).toBeGreaterThan(3);

      await page.mouse.move(0, 0);
      expect(await markContrast(toggle, 'start')).toBeGreaterThan(3);

      // The text goes with the fill.
      const { passes, violations } = await new AxeBuilder({ page })
        .include('.example__preview [aria-pressed="true"]')
        .withRules('color-contrast')
        .analyze();
      expect(violations).toEqual([]);
      expect(passes).toHaveLength(1);
    });
  }
};

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} theme`, () => {
    test.use({ colorScheme: theme, contextOptions: { reducedMotion: 'reduce' } });

    testPressedExamples(theme);
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  // The site's own theme can be the opposite of the forced background.
  for (const theme of ['light', 'dark'] as const) {
    test.describe(`forced ${colorScheme} background, ${theme} theme`, () => {
      test.use({
        colorScheme,
        contextOptions: { forcedColors: 'active', reducedMotion: 'reduce' },
      });

      test.beforeEach(async ({ page }) => {
        await openPage(page, 'docs/theme/');
        await page.evaluate((value) => {
          document.documentElement.dataset.theme = value;
        }, theme);
      });

      test('the color samples keep their color', async ({ page }) => {
        const samples = await page.locator(SAMPLES).evaluateAll((elements) =>
          elements.map((element) => ({
            painted: getComputedStyle(element).backgroundColor,
            real: (element as HTMLElement).style.backgroundColor,
          })),
        );

        expect(samples.length).toBeGreaterThan(50);
        expect(samples.filter(({ painted, real }) => painted !== real)).toEqual([]);
      });

      test('the samples have a border: one may have the color of the page', async ({ page }) => {
        const samples = page.locator('.color-overview__base .color-overview__swatch');
        const shades = page.locator('.color-overview__shade .color-overview__swatch');

        for (const sample of [samples.first(), samples.last(), shades.first(), shades.last()]) {
          expect(await contrastNear(sample, 0)).toBeGreaterThan(3);
        }
      });

      test('the selected and the focused swatch have a visible ring', async ({ page }) => {
        const selected = page.locator('[aria-checked="true"] .color-explorer__swatch');
        expect(await contrastNear(selected, 3)).toBeGreaterThan(3);

        const shade = page.locator('.color-overview__shade').nth(5);
        await shade.focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        await expect(shade).toBeFocused();
        expect(await contrastNear(shade.locator('.color-overview__swatch'), 3)).toBeGreaterThan(3);
      });

      test('the matches in a search result can be read', async ({ page }) => {
        await searchFor(page, 'button');
        const colorOf = (selector: string) =>
          page
            .locator(selector)
            .first()
            .evaluate((element) => getComputedStyle(element).color);

        expect(await colorOf('.search__excerpt mark')).toBe(await colorOf('.search__group-label'));
      });

      testPressedExamples(theme);

      test('the custom checkbox of the home has a visible focus ring', async ({ page }) => {
        await openPage(page, '');
        await page.evaluate((value) => {
          document.documentElement.dataset.theme = value;
        }, theme);

        // With the keyboard: after a click, the checkbox would show no ring.
        await page.getByRole('button', { exact: true, name: 'Your CSS' }).press('Enter');
        const checkbox = page.locator('[data-mode="own"]').getByRole('checkbox');
        await checkbox.focus();
        expect(await contrastNear(checkbox, 4)).toBeGreaterThan(3);
      });

      // Wide enough for the table of contents.
      test.describe('marks', () => {
        test.use({ viewport: { height: 800, width: 1440 } });

        test('the line of the table of contents goes on next to the other links', async ({
          page,
        }) => {
          const link = page.locator('.toc .toc__link:not([aria-current])').first();
          const line = await contrastAt(link, ({ height, x, y }) => ({
            x: x + 0.5,
            y: y + height / 2,
          }));

          expect(line).toBeGreaterThan(3);
        });

        for (const { edge, name, open, path, selected, unselected } of MARKS) {
          test(`${name} has a mark`, async ({ page }) => {
            await openPage(page, path);
            await page.evaluate((value) => {
              document.documentElement.dataset.theme = value;
            }, theme);
            await open?.(page);

            const marked = page.locator(selected).filter({ visible: true }).first();
            expect(await markContrast(marked, edge)).toBeGreaterThan(3);

            // The focus ring does not hide it.
            await marked.focus();
            expect(await markContrast(marked, edge)).toBeGreaterThan(3);

            if (unselected) {
              const other = page.locator(unselected).filter({ visible: true }).first();
              expect(await markContrast(other, edge)).toBeLessThan(1.5);
            }
          });
        }
      });
    });
  }
}
