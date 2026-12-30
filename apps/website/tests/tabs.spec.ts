import { expect, test } from '@playwright/test';

import { openPage } from './pages';

/** The tabs that share `getTabFromKey`, each on a page that has them. */
const TABS = [
  { name: 'an example', path: 'docs/components/button/', tablist: 'Example' },
  { name: 'the demo', path: 'docs/components/button/', tablist: 'Code of the demo' },
  {
    name: 'the package managers',
    path: 'docs/get-started/quick-start/',
    tablist: 'Package manager',
  },
];

for (const { name, path, tablist } of TABS) {
  test(`the arrows move between the tabs of ${name}, and leave the shortcuts to the browser`, async ({
    page,
  }) => {
    await openPage(page, path);
    const tabs = page.getByRole('tablist', { name: tablist }).first().getByRole('tab');
    await tabs.first().focus();
    await page.evaluate(() => {
      window.addEventListener('keydown', (event) => {
        document.body.dataset.taken = String(event.defaultPrevented);
      });
    });

    // Alt and an arrow go back and forward in Windows and Linux.
    for (const shortcut of [
      'Alt+ArrowRight',
      'Control+End',
      'Meta+ArrowRight',
      'Shift+ArrowRight',
    ]) {
      await page.keyboard.press(shortcut);
      await expect(tabs.first(), shortcut).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('body'), shortcut).toHaveAttribute('data-taken', 'false');
    }

    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  });
}
