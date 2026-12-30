import { expect, type Page, test } from '@playwright/test';

import { expectNoViolations, findOverflow } from './checks';
import { MANY_RELEASES_URL } from './many-releases';
import { openPage, PAGES } from './pages';

test('the package of a change is a word of its own', async ({ page }) => {
  await openPage(page, 'docs/releases/v0-1-0/');
  const change = page.getByRole('listitem').filter({ hasText: 'design tokens and styles' });

  expect(await change.textContent()).toMatch(/^theme: First release/);
});

test('nothing in the first release is a breaking change', async ({ page }) => {
  await openPage(page, 'docs/releases/v0-1-0/');

  await expect(page.getByRole('main').getByText('Breaking', { exact: true })).toHaveCount(0);
});

for (const path of PAGES.filter((path) => path.startsWith('docs/releases/'))) {
  test(`${path} has a summary when it shows a breaking change`, async ({ page }) => {
    await openPage(page, path);
    const main = page.getByRole('main');
    // Without the table of the earlier releases, which has the tag too.
    const breaking = main.locator(':is(dd, li) > .change__breaking');

    if ((await breaking.count()) > 0) {
      await expect(main.locator('.release-summary')).toBeVisible();
    }
  });
}

test('the summary of a release links to the docs', async ({ page }) => {
  await openPage(page, 'docs/releases/v0-2-0/');
  // The test above looks for this class.
  await expect(page.locator('li > .change__breaking')).toHaveCount(2);
  await page.locator('.release-summary').getByRole('link').click();

  await expect(page).toHaveURL(/\/jarl\/docs\/components\/field\/#/);
  await expect(page.locator(new URL(page.url()).hash)).toBeInViewport();
});

test.describe('with 57 releases', () => {
  // biome-ignore lint/style/useNamingConvention: the name of Playwright's option.
  test.use({ baseURL: MANY_RELEASES_URL });

  const rowsOf = (page: Page, name: string) =>
    page
      .getByRole('table', { name })
      .getByRole('row')
      .filter({ has: page.getByRole('link') });
  const summaryOf = (page: Page) => page.getByText('46 older releases');

  test.beforeEach(({ page }) => openPage(page, 'docs/releases/'));

  test('shows the latest one in full, with its breaking changes first', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('v0.15.0');
    await expect(page.locator('.install-command code')).toHaveText(
      '$ pnpm add @jarl-ui/react@0.15.0 @jarl-ui/theme@0.15.0',
    );
    await expect(page.getByRole('main').getByRole('term')).toHaveText([
      'Tooltip',
      'Button',
      'Checkbox',
      'Dialog',
      'Input',
      'InputNumber',
    ]);
    await expect(page.getByRole('definition').first()).toHaveText(/^Breaking: Rename /);
    await expect(page.getByRole('link', { name: 'Pull request #57' }).first()).toHaveCSS(
      'text-decoration-line',
      'underline',
    );
  });

  test('shows a change to both packages once, with their names', async ({ page }) => {
    const changesOf = (name: string) =>
      page.locator('.latest-release__group').filter({ hasText: name }).getByRole('definition');

    await expect(changesOf('Button')).toHaveText(['react, theme: Fix 0.15.0. (#337)']);
    // The same text in two pull requests is two changes.
    await expect(changesOf('Checkbox')).toHaveCount(2);
    // It breaks only one of the packages.
    await expect(changesOf('Tooltip').filter({ hasText: 'Rename' })).toHaveText([
      /^Breaking: Rename /,
      /^theme: Rename /,
    ]);
  });

  test('leaves room between the version and the command without a summary', async ({ page }) => {
    const title = await page.getByRole('heading', { level: 2 }).first().boundingBox();
    const command = await page.locator('.install-command').boundingBox();

    expect((command?.y ?? 0) - (title?.y ?? 0) - (title?.height ?? 0)).toBeGreaterThan(8);
  });

  test('the page of a release starts with its breaking changes', async ({ page }) => {
    await openPage(page, 'docs/releases/v0-14-0/');
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { level: 2 }).first()).toHaveText('Tooltip');
    await expect(main.locator('.prose').getByRole('listitem').first()).toHaveText(/^Breaking: /);
  });

  test('shows the ten before it, and folds the rest', async ({ page }) => {
    const earlier = rowsOf(page, 'Earlier releases');
    await expect(earlier).toHaveCount(10);
    await expect(earlier.first()).toContainText('v0.14.3');
    await expect(earlier.nth(3)).toContainText('v0.14.0');
    await expect(earlier.nth(3)).toContainText('Breaking');
    await expect(earlier.first()).toContainText(/[A-Z][a-z]{2} \d+, 20\d\d/);

    const older = rowsOf(page, 'Older releases');
    await expect(older).toHaveCount(0);
    await summaryOf(page).click();
    await expect(older).toHaveCount(46);
    await expect(older.first()).toContainText('v0.12.1');
    await expect(older.last()).toContainText('v0.1.0');
    await expect(older.last()).not.toContainText('Breaking');
  });

  test('unfolds the older ones with the keyboard', async ({ page }) => {
    await rowsOf(page, 'Earlier releases').last().getByRole('link').focus();
    await page.keyboard.press('Tab');
    await expect(summaryOf(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(rowsOf(page, 'Older releases').first().getByRole('link')).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('v0.12.1');
  });

  test('stays under four screens of a phone while folded', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 375 });

    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(3200);
  });

  test('names each row after its version', async ({ page }) => {
    await expect(page.getByRole('rowheader', { name: 'v0.14.3' })).toBeVisible();
  });

  test('the table fits next to where it turns into a list', async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 580 });

    expect(
      await page
        .locator('.table-scroll')
        .first()
        .evaluate((element) => element.scrollWidth - element.clientWidth),
    ).toBeLessThanOrEqual(0);
  });

  for (const width of [320, 375, 1280]) {
    test(`does not scroll sideways at ${width}px, folded or not`, async ({ page }) => {
      await page.setViewportSize({ height: 800, width });
      expect(await page.evaluate(findOverflow)).toEqual([]);
      await summaryOf(page).click();
      expect(await page.evaluate(findOverflow)).toEqual([]);
    });
  }

  for (const colorScheme of ['light', 'dark'] as const) {
    for (const width of [320, 1280]) {
      test(`has no axe violations unfolded, ${colorScheme}, ${width}px`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.setViewportSize({ height: 800, width });
        await summaryOf(page).click();

        await expectNoViolations(page);
      });
    }
  }
});
