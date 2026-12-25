import { expect, test } from '@playwright/test';

import { openPage } from './pages';

// With the theme, a real pointer and layout, which no test of the packages has together.
const testSlowPointer = () => {
  for (const [name, index] of [
    ['without an arrow', 0],
    ['with an arrow', 3],
  ] as const) {
    test(`stays open while a slow pointer goes to the message, ${name}`, async ({ page }) => {
      await openPage(page, 'docs/components/tooltip/');

      const trigger = page.locator('.example__preview').nth(index).locator('.jarl-button').first();
      const message = page.locator('.jarl-tooltip:popover-open');

      await trigger.scrollIntoViewIfNeeded();
      await trigger.hover();
      await expect(message).toBeVisible();

      const from = await trigger.boundingBox();
      const to = await message.boundingBox();

      if (!(from && to)) {
        throw new Error('The trigger and the message need a box.');
      }

      const x = from.x + from.width / 2;

      expect(to.y + to.height).toBeLessThan(from.y);

      for (let y = from.y + 1; y > to.y + to.height - 3; y -= 1) {
        await page.mouse.move(x, y);
        // Longer than the time the pointer has to cross an empty gap.
        await page.waitForTimeout(150);
      }

      await expect(message).toBeVisible();
    });
  }
};

test.describe('Tooltip', testSlowPointer);

test.describe('Tooltip in forced colors', () => {
  test.use({ contextOptions: { forcedColors: 'active', reducedMotion: 'reduce' } });
  testSlowPointer();
});
