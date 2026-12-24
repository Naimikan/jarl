import { expect, type Locator, test } from '@playwright/test';

import { openPage } from './pages';

const SAMPLES =
  '[class$="__swatch"], .color-explorer__tab-dot, .color-detail__sample, .color-detail__dot';

/** The contrast between the page and the pixel of `element` that is `offset` pixels out of its left edge. */
const contrastNear = async (element: Locator, offset: number) => {
  await element.scrollIntoViewIfNeeded();
  const box = await element.boundingBox();
  if (!box) {
    throw new Error('Not visible');
  }

  const page = element.page();
  const clip = { height: 1, width: 1, x: Math.round(box.x) - offset, y: box.y + box.height / 2 };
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
    });
  }
}
