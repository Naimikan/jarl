import { expect, type Page, test } from '@playwright/test';

import { openPage, PAGES, pageName } from './pages';

const FAILED = "Couldn't copy";
const QUICK_START = 'docs/get-started/quick-start/';

const rejectCopies = (page: Page) =>
  page.addInitScript(() => {
    navigator.clipboard.writeText = () =>
      Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError'));
  });

const removeClipboard = (page: Page) =>
  page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });

for (const [reason, breakClipboard] of [
  ['the browser rejects it', rejectCopies],
  ['the page has no clipboard, as without HTTPS', removeClipboard],
] as const) {
  test(`a copy that fails shows it and says so when ${reason}`, async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await breakClipboard(page);
    await openPage(page, '');
    const button = page.getByRole('button', { name: 'Copy install command' });
    await button.click();

    await expect(page.getByRole('status').filter({ hasText: FAILED })).toBeAttached();
    await expect(button.getByText(FAILED)).toBeVisible();
    // WCAG 2.5.3: the visible text is part of the name.
    await expect(button).toHaveAccessibleName(`${FAILED}. Copy install command`);
    await expect(page.getByText('Copied to clipboard')).not.toBeAttached();

    await expect(button).toHaveAccessibleName('Copy install command', { timeout: 10_000 });
    await expect(page.getByText(FAILED)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('a second copy in a row is announced again', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openPage(page, '');
  const button = page.getByRole('button', { name: 'Copy install command' });
  // Screen readers announce what is added to the live region.
  const announcements = await page
    .locator('.install-command')
    .getByRole('status')
    .evaluateHandle((status) => {
      const added: (string | null)[] = [];
      new MutationObserver((records) => {
        for (const { addedNodes } of records) {
          added.push(...Array.from(addedNodes, (node) => node.textContent));
        }
      }).observe(status, { childList: true, subtree: true });

      return added;
    });

  await button.click();
  await expect.poll(() => announcements.jsonValue()).toEqual(['Copied to clipboard']);
  await button.click();
  await expect
    .poll(() => announcements.jsonValue())
    .toEqual(['Copied to clipboard', 'Copied to clipboard']);
});

for (const path of PAGES) {
  test(`${pageName(path)} names each copy button differently`, async ({ page }) => {
    await openPage(page, path);
    const names = await page
      .locator('.copy-button')
      .filter({ visible: true })
      .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')));

    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
    expect(names, 'a button with no label of its own').not.toContain('Copy code');
  });
}

test('a copy button is named after its section', async ({ page }) => {
  await openPage(page, QUICK_START);
  // The heading also has a hidden link, which is not part of the name.
  await expect(
    page.getByRole('button', { exact: true, name: 'Copy code: Load the theme' }),
  ).toBeVisible();

  // Several blocks in the same section.
  await openPage(page, 'docs/get-started/styling/');
  await expect(
    page.getByRole('button', { exact: true, name: 'Copy code: With the theme, 2 of 3' }),
  ).toBeVisible();

  await openPage(page, 'docs/components/tooltip/');
  await expect(
    page.getByRole('button', { exact: true, name: 'Copy code: Icon button' }),
  ).toBeVisible();
});

for (const [place, path, selector] of [
  ['the install command', '', '.install-command'],
  ['the package managers', QUICK_START, '.example__toolbar'],
  ['a color token', 'docs/theme/', '.color-explorer__token'],
] as const) {
  test(`a failed copy next to ${place} fits in 320px`, async ({ page }) => {
    await rejectCopies(page);
    await page.setViewportSize({ height: 800, width: 320 });
    await openPage(page, path);
    const container = page.locator(selector).first();
    await container.getByRole('button', { name: /^Copy/ }).click();
    await expect(container.getByRole('button').getByText(FAILED)).toBeVisible();

    expect(
      await container.evaluate((element) => element.scrollWidth - element.clientWidth),
    ).toBeLessThanOrEqual(0);
  });
}

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { height: 800, width: 320 } });

  test('the copy button is in the line of the package managers', async ({ page }) => {
    await openPage(page, QUICK_START);
    const toolbar = page.locator('.example__toolbar').first();
    const tabs = await toolbar.getByRole('tablist').boundingBox();
    const button = await toolbar.getByRole('button', { name: /^Copy code/ }).boundingBox();

    expect(button?.width).toBe(44);
    expect(button?.y).toBeLessThan((tabs?.y ?? 0) + (tabs?.height ?? 0) / 2);

    // The tabs are 4px wider in Firefox and Safari, where the button would wrap with less room than this.
    expect((button?.x ?? 0) - (tabs?.x ?? 0) - (tabs?.width ?? 0)).toBeGreaterThanOrEqual(5);
  });
});
