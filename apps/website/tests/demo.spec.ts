import { expect, type Page, test } from '@playwright/test';

import { expectNoViolations } from './checks';
import { openPage, PAGES } from './pages';

const COMPONENT_PAGES = PAGES.filter((path) => /^docs\/components\/./.test(path));

/** What each demo does, and what the page says before and after. The ones that are missing change nothing. */
const CHANGES: Record<string, { after: string[]; before: string[]; use: (page: Page) => unknown }> =
  {
    checkbox: {
      before: ['[type="checkbox"]:not(:checked)'],
      after: ['[type="checkbox"]:checked'],
      use: (page) => demoOf(page).getByRole('checkbox').click(),
    },
    dialog: {
      before: ['<button aria-expanded="false">', '<div role="dialog" data-state="closed">'],
      after: ['<button aria-expanded="true" inert>', '<div role="dialog" data-state="open">'],
      use: (page) => demoOf(page).getByRole('button', { name: 'View invoice' }).click(),
    },
    field: {
      before: ['<input type="email">'],
      after: ['<input type="email" aria-invalid="true">'],
      use: (page) => demoOf(page).getByRole('button', { name: 'Save' }).click(),
    },
    'input-number': {
      before: ['<input role="spinbutton" aria-valuenow="2">', '<input type="hidden" value="2">'],
      after: ['<input role="spinbutton" aria-valuenow="12">', '<input type="hidden" value="12">'],
      use: (page) => demoOf(page).getByRole('spinbutton').press('End'),
    },
    radio: {
      before: ['[value="window"]:not(:checked)', '[value="aisle"]:not(:checked)'],
      after: ['[value="window"]:not(:checked)', '[value="aisle"]:checked'],
      use: (page) => demoOf(page).getByRole('radio', { name: 'Aisle' }).click(),
    },
    switch: {
      before: ['[role="switch"]:not(:checked)'],
      after: ['[role="switch"]:checked'],
      use: (page) => demoOf(page).getByRole('switch').click(),
    },
    tooltip: {
      before: ['<span role="tooltip" data-state="closed">'],
      after: ['<span role="tooltip" data-state="open">'],
      use: (page) => demoOf(page).getByRole('button', { name: 'Archive' }).hover(),
    },
  };

const demoOf = (page: Page) => page.locator('.demo__preview');

const nameOf = (path: string) => path.split('/').at(-2) ?? '';

const htmlTab = (page: Page) => page.getByRole('tab', { name: 'HTML it renders' });

const readCaption = (page: Page) =>
  page
    .locator('.live-caption__part')
    .evaluateAll((parts) =>
      parts.map((part) => (part.textContent ?? '').replace(/\s+/g, ' ').trim()),
    );

/** Where things are in the page, and not in the window: the focus may scroll it. */
const placeOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => Math.round(element.getBoundingClientRect().top + window.scrollY));

test('there is a component page to check', () => {
  expect(COMPONENT_PAGES.length).toBeGreaterThan(9);
});

for (const path of COMPONENT_PAGES) {
  const name = nameOf(path);

  test(`${path} opens with its demo, its links and its size`, async ({ page }) => {
    await openPage(page, path);

    await expect(page.locator('h1 + p + .page-actions ~ .demo ~ #import')).toHaveCount(1);
    await expect(page.locator('.page-actions a').first()).toHaveText(/(APG|MDN|WAI)\)/);
    await expect(
      page.locator('.page-actions').getByRole('link', { name: 'Source' }),
    ).toHaveAttribute(
      'href',
      `https://github.com/Naimikan/jarl/tree/main/packages/react/src/components/${name}`,
    );
    await expect(page.locator('.page-actions__size')).toHaveText(
      /^Size of the component: [\d.]+ k?B with brotli$/,
    );
    await expect(page.getByRole('tab', { name: 'React' })).toHaveAttribute('aria-selected', 'true');
    // In the first screen of a laptop.
    const box = await demoOf(page).boundingBox();
    expect((box?.y ?? Number.POSITIVE_INFINITY) + (box?.height ?? 0)).toBeLessThan(720);
  });

  const change = CHANGES[name];

  if (change) {
    test(`using the demo of ${name} does not move its whole HTML, and lights what changes`, async ({
      page,
    }) => {
      await openPage(page, path);
      await htmlTab(page).click();
      const fold = page.getByRole('button', { name: 'Show all the code' });

      if (await fold.isVisible()) {
        await fold.click();
      }

      const before = await placeOf(page, '#import');
      const html = await page.locator('.live-html').textContent();

      await change.use(page);

      // Only `:checked` changes no attribute.
      if (!change.after[0].startsWith('[')) {
        await expect(page.locator('.live-html')).not.toHaveText(html ?? '');
      }

      await expect(page.locator('.live-html')).not.toContainText(/\schecked/);
      expect(await placeOf(page, '#import')).toBe(before);
    });
  } else {
    test(`the demo of ${name} changes nothing, and says nothing under it`, async ({ page }) => {
      await openPage(page, path);

      await expect(page.locator('.live-caption')).toHaveCount(0);
    });
  }

  for (const width of change ? [320, 1280] : []) {
    test(`the demo of ${name} says what changes and moves nothing, at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ height: 800, width });
      await openPage(page, path);

      await expect.poll(() => readCaption(page)).toEqual(change.before);
      const places = [await placeOf(page, '.demo__toolbar'), await placeOf(page, '#import')];

      await change.use(page);

      await expect.poll(() => readCaption(page)).toEqual(change.after);
      expect([await placeOf(page, '.demo__toolbar'), await placeOf(page, '#import')]).toEqual(
        places,
      );
    });
  }

  test(`the whole HTML of the demo of ${name} is the one in the page`, async ({ page }) => {
    await openPage(page, path);
    await htmlTab(page).click();
    const code = page.locator('.live-html');

    await expect(code).toContainText('jarl-');
    // Every class of the demo, and none of React's ids, which change with each build.
    const classes = await demoOf(page)
      .locator('[class*="jarl-"]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('class') ?? ''));
    expect(classes.length).toBeGreaterThan(0);

    for (const value of classes) {
      await expect(code).toContainText(`class="${value}"`);
    }

    await expect(code).not.toContainText(/_r_/i);
    // Nor of this site: people would look for them in the code.
    const written = ((await code.textContent()) ?? '').matchAll(/class="([^"]*)"/g);
    const names = [...written].flatMap(([, value]) => value.split(' '));
    expect(names.filter((value) => !value.startsWith('jarl-'))).toEqual([]);
  });

  test(`the demo of ${name} is in the middle of its box, and its styles move nothing`, async ({
    page,
  }) => {
    for (const width of [375, 1280]) {
      await page.setViewportSize({ height: 800, width });
      await openPage(page, path);
      const [stage, preview] = [
        await page.locator('.demo__stage').boundingBox(),
        await demoOf(page).boundingBox(),
      ];
      const above = (preview?.y ?? 0) - (stage?.y ?? 0);
      const below = (stage?.height ?? 0) - above - (preview?.height ?? 0);
      expect(Math.abs(above - below), `${width}px`).toBeLessThanOrEqual(1);

      const places = [
        await placeOf(page, '.demo__toolbar'),
        (await page.getByRole('button', { exact: true, name: 'No CSS' }).boundingBox())?.x,
      ];
      await page.getByRole('button', { exact: true, name: 'No CSS' }).click();
      await expect(demoOf(page)).toHaveAttribute('data-unstyled', 'all');
      expect([
        await placeOf(page, '.demo__toolbar'),
        (await page.getByRole('button', { exact: true, name: 'No CSS' }).boundingBox())?.x,
      ]).toEqual(places);
    }
  });

  test(`the demo of ${name} has no style of the theme with "No CSS"`, async ({ page }) => {
    await openPage(page, path);
    await page.getByRole('button', { exact: true, name: 'No CSS' }).click();

    // Next to a plain element of the same kind, which has only the styles of the browser.
    const leftovers = await demoOf(page)
      .locator('[class*="jarl-"]')
      .evaluateAll((elements) =>
        elements
          .filter((element) => {
            const plain = document.createElement(element.localName);

            for (const attribute of ['type', 'popover']) {
              const value = element.getAttribute(attribute);

              if (value !== null) {
                plain.setAttribute(attribute, value);
              }
            }

            element.after(plain);
            const [styled, native] = [element, plain].map((item) => {
              const { backgroundColor, borderRadius, display, fontWeight, paddingLeft } =
                getComputedStyle(item);
              const backdrop = getComputedStyle(item, '::backdrop').backgroundColor;

              return [
                backgroundColor,
                backdrop,
                borderRadius,
                display,
                fontWeight,
                paddingLeft,
              ].join();
            });
            plain.remove();

            return styled !== native;
          })
          .map((element) => element.className),
      );
    expect(leftovers).toEqual([]);
  });
}

test('the open dialog leaves in view the HTML it changes, with and without the theme', async ({
  page,
}) => {
  await openPage(page, 'docs/components/dialog/');

  for (const styles of ['Theme', 'No CSS']) {
    await page.getByRole('button', { exact: true, name: styles }).click();
    await demoOf(page).getByRole('button', { name: 'View invoice' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const [over, under] = [
      await dialog.boundingBox(),
      await page.locator('.live-caption').boundingBox(),
    ];
    expect((over?.y ?? 0) + (over?.height ?? 0), styles).toBeLessThan(under?.y ?? 0);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  }
});

test('Tab goes from the tabs to the HTML, which has nothing else to focus', async ({ page }) => {
  await openPage(page, 'docs/components/switch/');
  await htmlTab(page).click();
  await page.keyboard.press('Tab');

  await expect(page.getByRole('tabpanel', { name: 'HTML it renders' })).toBeFocused();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`what changes can be read with forced colors on a ${colorScheme} background`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ colorScheme, forcedColors: 'active' });
    const page = await context.newPage();

    for (const name of ['input-number', 'radio']) {
      await openPage(page, `docs/components/${name}/`);
      await htmlTab(page).click();
      const marks = page.locator('.demo mark');
      await expect(marks.first()).toBeVisible();

      // The text of the page, on its background.
      const colors = await marks.evaluateAll((elements) =>
        elements
          .flatMap((element) => [element, ...element.querySelectorAll('*')])
          .map((element) => getComputedStyle(element).color),
      );
      const [text, background] = await page.locator('.live-html').evaluate((element) => {
        const { backgroundColor, color } = getComputedStyle(element);
        return [color, backgroundColor];
      });
      expect(new Set(colors)).toEqual(new Set([text]));
      expect(
        new Set(
          await marks.evaluateAll((elements) =>
            elements.map((element) => getComputedStyle(element).backgroundColor),
          ),
        ),
      ).toEqual(new Set([background]));
    }

    await context.close();
  });
}

test('long code folds, and its button brings the rest', async ({ page }) => {
  await openPage(page, 'docs/components/dialog/');
  const last = page.locator('.demo .example__code [data-line]').last();
  const fold = page.getByRole('button', { name: 'Show all the code' });
  const isCut = () =>
    last.evaluate((line) => {
      const pre = line.closest('pre')?.getBoundingClientRect();

      return line.getBoundingClientRect().top >= (pre?.bottom ?? 0);
    });

  expect(await isCut()).toBe(true);
  await fold.click();
  expect(await isCut()).toBe(false);

  const less = page.getByRole('button', { name: 'Show less' });
  await less.click();
  expect(await isCut()).toBe(true);
  await expect(fold).toBeInViewport();
  await expect(fold).toBeFocused();
});

test('short code does not fold', async ({ page }) => {
  await openPage(page, 'docs/components/switch/');

  await expect(page.locator('.demo .fold__bar')).toHaveCount(0);
});

test('the copy button of the demo copies all the code, folded or not', async ({
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openPage(page, 'docs/components/dialog/');

  await page.getByRole('button', { exact: true, name: 'Copy code: Dialog' }).click();

  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toMatch(/^<Dialog>[\s\S]*<\/Dialog>$/);
});

test('a demo that does nothing on a touch screen says so there', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await openPage(page, 'docs/components/tooltip/');

  await expect(page.getByText('Tooltips do not open on touch screens.')).toBeVisible();
  await expect(page.locator('.live-caption')).toBeHidden();
  await context.close();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme}`, () => {
    test.use({ colorScheme });

    for (const path of COMPONENT_PAGES) {
      test(`the HTML of ${path} has no axe violations`, async ({ page }) => {
        await openPage(page, path);
        await htmlTab(page).click();

        await expectNoViolations(page);
      });
    }
  });
}
