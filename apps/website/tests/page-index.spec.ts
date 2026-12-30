import { expect, type Page, test } from '@playwright/test';

import { expectNoViolations } from './checks';
import { openPage } from './pages';

// One of the longest pages, with a section whose name does not fit in the bar of a phone.
const LONG_PAGE = 'docs/components/input-number/';
const LONG_SECTION = {
  id: 'inputnumberincrement-and-inputnumberdecrement',
  name: 'InputNumberIncrement and InputNumberDecrement',
};

const findSidebar = (page: Page) => page.locator('.toc');
const findBar = (page: Page) => page.locator('.toc-compact');
const findToggle = (page: Page) => page.locator('.toc-compact__summary');
const findPanel = (page: Page) => findBar(page).getByRole('navigation');

const readScroll = (page: Page) => page.evaluate(() => window.scrollY);

/** Whether the current section shows whole inside the list that scrolls. */
const isCurrentInView = (list: Element) => {
  const current = list.querySelector('[aria-current]')?.getBoundingClientRect();
  const box = list.getBoundingClientRect();

  return current !== undefined && current.top >= box.top && current.bottom <= box.bottom;
};

test.describe('the sidebar', () => {
  test.use({ viewport: { height: 900, width: 1440 } });

  test('follows the reader without moving the page', async ({ page }) => {
    await openPage(page, LONG_PAGE);
    const sidebar = findSidebar(page);

    for (const id of [LONG_SECTION.id, 'invalid', 'import']) {
      await page.evaluate((value) => document.getElementById(value)?.scrollIntoView(), id);
      const scroll = await readScroll(page);

      await expect(sidebar.locator('[aria-current]')).toHaveAttribute('href', `#${id}`);
      await expect.poll(() => sidebar.evaluate(isCurrentInView)).toBe(true);
      expect(await readScroll(page)).toBe(scroll);
    }
  });

  test('marks no section before the first one', async ({ page }) => {
    await openPage(page, LONG_PAGE);
    const sidebar = findSidebar(page);
    await page.evaluate(() => document.getElementById('import')?.scrollIntoView());
    await expect(sidebar.locator('[aria-current]')).toHaveCount(1);

    await page.evaluate(() => window.scrollTo(0, 0));

    await expect(sidebar.locator('[aria-current]')).toHaveCount(0);
  });

  test('stays still while the mouse is on it', async ({ page }) => {
    await openPage(page, LONG_PAGE);
    const sidebar = findSidebar(page);
    await sidebar.hover();

    await page.evaluate((id) => document.getElementById(id)?.scrollIntoView(), LONG_SECTION.id);

    await expect(sidebar.locator('[aria-current]')).toHaveText(LONG_SECTION.name);
    expect(await sidebar.evaluate((element) => element.scrollTop)).toBe(0);
  });
});

for (const [width, shown, hidden] of [
  [1280, '.toc', '.toc-compact'],
  [1279, '.toc-compact', '.toc'],
] as const) {
  test(`only ${shown} shows at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ height: 800, width });
    await openPage(page, LONG_PAGE);

    await expect(page.locator(shown)).toBeVisible();
    await expect(page.locator(hidden)).toBeHidden();
  });
}

for (const width of [375, 1100]) {
  test.describe(`the bar at ${width}px`, () => {
    test.use({ viewport: { height: 700, width } });

    test('names the current section under the header', async ({ page }) => {
      await openPage(page, LONG_PAGE);
      await expect(findToggle(page)).toHaveText('On this page');

      await page.evaluate((id) => {
        window.location.hash = id;
      }, LONG_SECTION.id);
      await expect(findToggle(page)).toHaveText(`On this page ${LONG_SECTION.name}`);

      const header = await page.getByRole('banner').boundingBox();
      const bar = await findBar(page).boundingBox();
      const heading = await page.locator(`#${LONG_SECTION.id}`).boundingBox();
      expect(bar?.y).toBe(header?.height);
      expect(heading?.y).toBeGreaterThan((bar?.y ?? 0) + (bar?.height ?? 0));
    });

    test('opens the list over the text, at the current section', async ({ page }) => {
      await openPage(page, `${LONG_PAGE}#${LONG_SECTION.id}`);
      await expect(findToggle(page)).toContainText(LONG_SECTION.name);
      const heading = page.locator(`#${LONG_SECTION.id}`);
      const before = await heading.boundingBox();

      await findToggle(page).click();

      await expect(findPanel(page)).toBeInViewport({ ratio: 1 });
      await expect.poll(() => findPanel(page).evaluate(isCurrentInView)).toBe(true);
      expect(await heading.boundingBox()).toEqual(before);
      await expectNoViolations(page);
    });

    test('goes to a section, closes and leaves the focus there', async ({ page }) => {
      await openPage(page, `${LONG_PAGE}#${LONG_SECTION.id}`);
      await findToggle(page).press('Enter');
      await findPanel(page).getByRole('link', { name: 'Mouse wheel' }).press('Enter');

      await expect(findPanel(page)).toBeHidden();
      await expect(page).toHaveURL(/#mouse-wheel$/);
      await expect(findToggle(page)).toHaveText('On this page Mouse wheel');

      await page.keyboard.press('Tab');
      const isPastHeading = await page.evaluate(() => {
        const heading = document.getElementById('mouse-wheel');
        const position = heading?.compareDocumentPosition(document.activeElement as Element) ?? 0;
        return Boolean(position & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      expect(isPastHeading).toBe(true);
    });

    test('closes with Escape, a press outside and a Tab that leaves it', async ({ page }) => {
      await openPage(page, LONG_PAGE);
      const toggle = findToggle(page);
      const panel = findPanel(page);

      await toggle.press('Enter');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
      await expect(toggle).toBeFocused();

      await toggle.click();
      await panel.click({ position: { x: 3, y: 3 } });
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();

      await toggle.click();
      await expect(panel).toBeVisible();
      await page.mouse.click(5, 690);
      await expect(panel).toBeHidden();

      await toggle.press('Enter');
      await panel.getByRole('link').last().focus();
      await page.keyboard.press('Tab');
      await expect(panel).toBeHidden();
    });

    test('keeps the page still when it or the header gets the focus', async ({ page }) => {
      await openPage(page, LONG_PAGE);
      await page.evaluate(() => window.scrollTo(0, 5000));

      await findToggle(page).focus();
      expect(await readScroll(page)).toBe(5000);

      await page.keyboard.press('Shift+Tab');
      expect(await readScroll(page)).toBe(5000);
    });
  });
}

test('the bar goes away with the text on a low screen', async ({ page }) => {
  await page.setViewportSize({ height: 360, width: 740 });
  await openPage(page, `${LONG_PAGE}#${LONG_SECTION.id}`);

  await expect(findToggle(page)).not.toBeInViewport();
  const header = await page.getByRole('banner').boundingBox();
  const heading = await page.locator(`#${LONG_SECTION.id}`).boundingBox();
  expect(heading?.y).toBeLessThan((header?.height ?? 0) + 40);
});

test('the header does not cover the bar on a low screen', async ({ page }) => {
  await page.setViewportSize({ height: 360, width: 740 });
  await openPage(page, LONG_PAGE);
  await page.evaluate(() => window.scrollTo(0, 56));
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
  await breadcrumb.getByRole('link').first().focus();

  await page.keyboard.press('Shift+Tab');

  await expect(findToggle(page)).toBeFocused();
  const header = await page.getByRole('banner').boundingBox();
  const toggle = await findToggle(page).boundingBox();
  expect(toggle?.y).toBeGreaterThanOrEqual(header?.height ?? 0);
});

test('Escape closes the search before the list', async ({ page }) => {
  await page.setViewportSize({ height: 700, width: 1100 });
  await openPage(page, LONG_PAGE);
  await findToggle(page).click();
  await findPanel(page).click({ position: { x: 3, y: 3 } });
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('combobox', { name: 'Search docs' })).toBeFocused();

  await page.keyboard.press('Escape');

  await expect(page.getByRole('combobox', { name: 'Search docs' })).toBeHidden();
  await expect(findPanel(page)).toBeVisible();
});

test('a scroll with a finger does not close the list', async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { height: 700, width: 375 },
  });
  const page = await context.newPage();
  await openPage(page, LONG_PAGE);
  await findToggle(page).tap();

  const session = await context.newCDPSession(page);
  await session.send('Input.synthesizeScrollGesture', { x: 180, y: 660, yDistance: -40 });
  expect(await readScroll(page)).toBeGreaterThan(0);
  await expect(findPanel(page)).toBeVisible();

  await page.touchscreen.tap(5, 690);
  await expect(findPanel(page)).toBeHidden();
  await context.close();
});

test('the list has room at a zoom of 400%', async ({ page }) => {
  await page.setViewportSize({ height: 180, width: 320 });
  await openPage(page, LONG_PAGE);
  await findToggle(page).click();

  const links = findPanel(page).getByRole('link');
  const last = await links.last().boundingBox();
  const panel = await findPanel(page).boundingBox();
  expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThan((panel?.y ?? 0) + (panel?.height ?? 0));

  await links.filter({ hasText: 'Mouse wheel' }).click();
  await expect(page.locator('#mouse-wheel')).toBeInViewport();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { height: 700, width: 375 } });

  test('the bar opens the list', async ({ page }) => {
    await openPage(page, LONG_PAGE);
    await findToggle(page).click();
    await findPanel(page).getByRole('link', { name: 'Mouse wheel' }).click();

    await expect(page.locator('#mouse-wheel')).toBeInViewport();
  });
});
