import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

import { openPage, PAGES, pageName, searchFor } from './pages';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const expectNoViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();

  expect(
    violations.map(({ help, id, nodes }) => ({
      help,
      id,
      targets: nodes.map((node) => node.target.join(' ')),
    })),
  ).toEqual([]);
};

for (const colorScheme of ['light', 'dark'] as const) {
  // Tables, the navigation and the header are laid out in another way on a phone.
  for (const width of [320, 1280]) {
    test.describe(`${colorScheme}, ${width}px`, () => {
      test.use({ colorScheme, viewport: { height: 800, width } });

      for (const path of PAGES) {
        test(`${pageName(path)} has no axe violations`, async ({ page }) => {
          await openPage(page, path);

          await expectNoViolations(page);
        });
      }

      test('the search with results has no axe violations', async ({ page }) => {
        await openPage(page, '');
        await searchFor(page, 'button');

        await expectNoViolations(page);
      });

      test('an example with its code shown has no axe violations', async ({ page }) => {
        await openPage(page, 'docs/components/button/');

        const tabs = await page.getByRole('tab', { name: 'Code' }).all();
        expect(tabs.length).toBeGreaterThan(0);

        for (const tab of tabs) {
          await tab.click();
          await expect(tab).toHaveAttribute('aria-selected', 'true');
        }

        await expectNoViolations(page);
      });
    });
  }

  test.describe(`${colorScheme}, menu`, () => {
    test.use({ colorScheme, viewport: { height: 800, width: 320 } });

    test('the open mobile menu has no axe violations', async ({ page }) => {
      await openPage(page, 'docs/components/button/');
      await page.getByRole('button', { name: 'Menu' }).click();
      await expect(page.getByRole('navigation', { name: 'Documentation' })).toBeVisible();

      await expectNoViolations(page);
    });
  });
}
