import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { openPage, PAGES, pageName } from './pages';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

for (const colorScheme of ['light', 'dark'] as const) {
  // Tables, the navigation and the header are laid out in another way on a phone.
  for (const width of [320, 1280]) {
    test.describe(`${colorScheme}, ${width}px`, () => {
      test.use({ colorScheme, viewport: { height: 800, width } });

      for (const path of PAGES) {
        test(`${pageName(path)} has no axe violations`, async ({ page }) => {
          await openPage(page, path);

          const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();

          expect(
            violations.map(({ help, id, nodes }) => ({
              help,
              id,
              targets: nodes.map((node) => node.target.join(' ')),
            })),
          ).toEqual([]);
        });
      }
    });
  }
}
