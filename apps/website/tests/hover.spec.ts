import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { devices, expect, test } from '@playwright/test';

import { openPage } from './pages';

// Not the ones of Pagefind, which the website does not load.
const OUT = fileURLToPath(new URL('../out/_next', import.meta.url));

const { defaultBrowserType: _, ...phone } = devices['Pixel 7'];

// A phone keeps `:hover` on what was tapped last, until something else is.
test.describe('on a phone', () => {
  test.use(phone);

  test('every hover style but the one of the heading links needs a device that hovers', async ({
    page,
  }) => {
    const files = readdirSync(OUT, { encoding: 'utf8', recursive: true }).filter((file) =>
      file.endsWith('.css'),
    );
    await openPage(page, '');

    const { all, onTouch } = await page.evaluate(
      (sheets) => {
        const all: string[] = [];
        const onTouch: string[] = [];

        const collect = (rules: CSSRuleList, applies: boolean, parent = '') => {
          for (const rule of rules) {
            const selector =
              rule instanceof CSSStyleRule ? `${parent} ${rule.selectorText}`.trim() : parent;

            if (rule instanceof CSSStyleRule && rule.selectorText.includes(':hover')) {
              all.push(selector);

              if (applies) {
                onTouch.push(selector);
              }
            }

            if ('cssRules' in rule) {
              const matches = !(
                rule instanceof CSSMediaRule && /^\(hover:\s*hover\)/.test(rule.conditionText)
              );
              collect(rule.cssRules as CSSRuleList, applies && matches, selector);
            }
          }
        };

        for (const text of sheets) {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(text);
          collect(sheet.cssRules, true);
        }

        return { all, onTouch };
      },
      files.map((file) => readFileSync(join(OUT, file), 'utf8')),
    );

    expect(all.length).toBeGreaterThan(0);
    // A tap on a heading shows the link to it, which nothing else does on a phone.
    expect(onTouch.filter((selector) => !/:hover \.anchor$/.test(selector))).toEqual([]);
  });

  test('a tap on a heading shows the link to it', async ({ page }) => {
    await openPage(page, 'docs/components/button/');
    const heading = page.locator('h2').first();
    await expect(heading.locator('.anchor')).toHaveCSS('opacity', '0');
    // On its text: the middle of the heading may be the link, which moves the page.
    await heading.tap({ position: { x: 5, y: 5 } });

    await expect(heading.locator('.anchor')).toHaveCSS('opacity', '1');
  });

  test('the next page link looks the same after a tap', async ({ page }) => {
    await openPage(page, 'docs/components/');
    const link = page.locator('.page-nav__link').last();
    const title = link.locator('.page-nav__title');
    // Without the navigation, as after going back.
    await link.evaluate((element) =>
      element.addEventListener('click', (event) => event.preventDefault(), { capture: true }),
    );
    await link.tap();

    expect(await link.evaluate((element) => element.matches(':hover'))).toBe(true);
    await expect(title).toHaveCSS('text-decoration-line', 'none');
  });
});

test('the next page link is underlined under the mouse', async ({ page }) => {
  await openPage(page, 'docs/components/');
  const link = page.locator('.page-nav__link').last();
  await link.hover();

  await expect(link.locator('.page-nav__title')).toHaveCSS('text-decoration-line', 'underline');
});
