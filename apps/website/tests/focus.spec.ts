import { expect, type Page, test } from '@playwright/test';

import { MANY_RELEASES_URL } from './many-releases';
import { openHomeMode, openPage, PAGES, pageName } from './pages';

const MAX_STOPS = 500;

/** Marks the elements that have an outline without the focus: theirs does not show where it is. */
const markOutlined = () => {
  for (const element of document.querySelectorAll('*')) {
    element.toggleAttribute('data-outlined', getComputedStyle(element).outlineStyle !== 'none');
  }
};

/** The focused element, and what keeps its focus indicator from being seen. `null` out of the page. */
const readFocus = () => {
  const focused = document.activeElement;

  if (!focused || focused === document.body) {
    return null;
  }

  if (!focused.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
    return { isFirstVisit: true, problem: `<${focused.localName}>: not visible` };
  }

  // The canvas turns any color syntax into sRGB.
  const toRgba = (color: string) => {
    const context = new OffscreenCanvas(1, 1).getContext('2d');
    if (!context) {
      throw new Error('No 2D context');
    }
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data];
  };
  const luminance = (color: string) => {
    const [red = 0, green = 0, blue = 0] = toRgba(color).map((value) => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };

  // A group can draw the ring of the field inside it, and a button the one of a part of it. Only outlines
  // count: a box shadow is not drawn in forced colors.
  const hasOutline = (element: Element) =>
    getComputedStyle(element).outlineStyle !== 'none' && !element.hasAttribute('data-outlined');
  let ringed: Element | null = focused;
  while (ringed && !hasOutline(ringed)) {
    ringed = ringed.parentElement;
  }
  ringed ??= [...focused.querySelectorAll('*')].find(hasOutline) ?? null;

  const text = focused.getAttribute('aria-label') ?? focused.textContent?.trim().slice(0, 40);
  const name = `<${focused.localName} class="${focused.getAttribute('class') ?? ''}"> ${text}`;
  const isFirstVisit = !focused.hasAttribute('data-visited');
  focused.setAttribute('data-visited', '');

  if (!ringed) {
    return { isFirstVisit, problem: `${name}: no outline` };
  }

  const { outlineColor, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(ringed);
  const reach = Number.parseFloat(outlineOffset) + Number.parseFloat(outlineWidth);

  // `auto` is the browser's own ring, which does not follow the width.
  if (
    (outlineStyle !== 'auto' && Number.parseFloat(outlineWidth) < 2) ||
    toRgba(outlineColor)[3] === 0
  ) {
    return { isFirstVisit, problem: `${name}: outline of ${outlineWidth} ${outlineColor}` };
  }

  // WCAG 1.4.11. An inner ring is drawn on the element, an outer one on what is behind it.
  let backdrop = Number.parseFloat(outlineOffset) < 0 ? ringed : ringed.parentElement;
  while (backdrop && toRgba(getComputedStyle(backdrop).backgroundColor)[3] !== 255) {
    backdrop = backdrop.parentElement;
  }
  const background = getComputedStyle(backdrop ?? document.documentElement).backgroundColor;
  const [darker = 0, lighter = 0] = [luminance(outlineColor), luminance(background)].sort(
    (a, b) => a - b,
  );
  const contrast = (lighter + 0.05) / (darker + 0.05);
  if (outlineStyle !== 'auto' && contrast < 3) {
    return { isFirstVisit, problem: `${name}: ring with a contrast of ${contrast.toFixed(2)}` };
  }

  const rect = ringed.getBoundingClientRect();
  const ring = {
    bottom: rect.bottom + reach,
    left: rect.left - reach,
    right: rect.right + reach,
    top: rect.top - reach,
  };
  const cutBy = (box: typeof ring) =>
    (['top', 'right', 'bottom', 'left'] as const).filter((side) =>
      side === 'top' || side === 'left' ? ring[side] < box[side] - 1 : ring[side] > box[side] + 1,
    );

  // Up and down the page can scroll, so only its sides cut a ring for good.
  const cut = cutBy({
    bottom: Number.POSITIVE_INFINITY,
    left: 0,
    right: document.documentElement.clientWidth,
    top: Number.NEGATIVE_INFINITY,
  });
  if (cut.length > 0) {
    return { isFirstVisit, problem: `${name}: ring cut by the screen (${cut.join(', ')})` };
  }

  for (let child = ringed; child.parentElement; child = child.parentElement) {
    if (getComputedStyle(child).position === 'fixed') {
      break;
    }

    const parent: Element = child.parentElement;
    if (parent === document.body || getComputedStyle(parent).overflow === 'visible') {
      continue;
    }

    const box = parent.getBoundingClientRect();
    const left = box.left + parent.clientLeft;
    const top = box.top + parent.clientTop;
    const cutSides = cutBy({
      bottom: top + parent.clientHeight,
      left,
      right: left + parent.clientWidth,
      top,
    });
    if (cutSides.length > 0) {
      const parentName = `${parent.localName}.${parent.getAttribute('class')}`;
      return {
        isFirstVisit,
        problem: `${name}: ring cut by ${parentName} (${cutSides.join(', ')})`,
      };
    }
  }

  // WCAG 2.4.11: a sticky header, or anything else, may not cover the whole element.
  const { bottom, left, right, top } = focused.getBoundingClientRect();
  const isSeen = [
    [left + 2, top + 2],
    [right - 2, top + 2],
    [left + 2, bottom - 2],
    [right - 2, bottom - 2],
    [(left + right) / 2, (top + bottom) / 2],
  ].some(([x = 0, y = 0]) => {
    const hit = document.elementFromPoint(x, y);
    return focused.contains(hit);
  });

  return { isFirstVisit, problem: isSeen ? undefined : `${name}: covered` };
};

/** Goes through a page with `key`, and returns the stops and what is wrong with them. */
const tabThrough = async (page: Page, path: string, key: 'Shift+Tab' | 'Tab') => {
  await openPage(page, path);

  await page.evaluate(() => {
    for (const details of document.querySelectorAll<HTMLDetailsElement>('.older-releases')) {
      details.open = true;
    }
  });
  await page.evaluate(markOutlined);

  const problems: string[] = [];
  let stops = 0;

  for (; stops < MAX_STOPS; stops++) {
    await page.keyboard.press(key);
    const focus = await page.evaluate(readFocus);

    if (!focus?.isFirstVisit) {
      break;
    }
    if (focus.problem) {
      problems.push(`${key}: ${focus.problem}`);
    }
  }

  return { problems, stops };
};

const MODES = {
  dark: { colorScheme: 'dark' },
  'forced colors': { contextOptions: { forcedColors: 'active', reducedMotion: 'reduce' } },
  light: { colorScheme: 'light' },
} as const;

for (const [mode, options] of Object.entries(MODES)) {
  // Between a phone and the sidebar, the index is a sticky bar over a wider text.
  for (const width of mode === 'light' ? [320, 1100, 1280] : [320, 1280]) {
    test.describe(`${mode}, ${width}px`, () => {
      test.use({ ...options, viewport: { height: 800, width } });

      for (const path of [...PAGES, `${MANY_RELEASES_URL}docs/releases/`]) {
        test(`${pageName(path)} shows the focus on every Tab stop`, async ({ page }) => {
          const forward = await tabThrough(page, path, 'Tab');
          // Backwards the page scrolls up, and the element ends next to the sticky header.
          const backward = await tabThrough(page, path, 'Shift+Tab');

          expect([...forward.problems, ...backward.problems]).toEqual([]);
          // The skip link, the header and something in the page.
          expect(forward.stops).toBeGreaterThan(3);
          expect(forward.stops).toBeLessThan(MAX_STOPS);
          expect(backward.stops).toBe(forward.stops);
          expect(
            (await page.evaluate(readScrollingLists)).filter(({ tabStop }) => tabStop),
          ).toEqual([]);
        });
      }

      for (const homeMode of ['No CSS', 'Your CSS']) {
        test(`the form of the home with "${homeMode}" shows the focus`, async ({ page }) => {
          await openHomeMode(page, homeMode);
          await page.evaluate(markOutlined);
          const focused = page.locator('.style-demo form :focus');
          const problems: string[] = [];
          let stops = 0;

          await page.getByRole('button', { exact: true, name: 'Your CSS' }).focus();
          for (; stops < MAX_STOPS; stops++) {
            await page.keyboard.press('Tab');
            if ((await focused.count()) === 0) {
              break;
            }
            const focus = await page.evaluate(readFocus);
            if (focus?.problem) {
              problems.push(focus.problem);
            }
          }

          expect(problems).toEqual([]);
          // The two fields, the checkbox and the two buttons.
          expect(stops).toBe(5);
        });
      }
    });
  }
}

/** The lists of links that scroll, what they keep around the focused link, and whether they take the focus. */
const readScrollingLists = () =>
  [...document.querySelectorAll('*')]
    .filter((element) => element.checkVisibility() && element.querySelector('a[href], button'))
    .map((element) => {
      const style = getComputedStyle(element);
      const scrollsDown =
        /auto|scroll/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 1;
      const scrollsSideways =
        /auto|scroll/.test(style.overflowX) && element.scrollWidth > element.clientWidth + 1;

      return { element, scrollsDown, scrollsSideways, style };
    })
    .filter(({ scrollsDown, scrollsSideways }) => scrollsDown || scrollsSideways)
    .map(({ element, scrollsDown, style }) => ({
      name: element.getAttribute('class')?.split(' ')[0],
      // Only up and down, where a link or the name of its group is left at the edge.
      padded: !scrollsDown || Number.parseFloat(style.scrollPaddingTop) > 0,
      // Firefox makes an element that scrolls a Tab stop with no name, even with links inside.
      tabStop: element.getAttribute('tabindex') !== '-1',
    }));

// Firefox scrolls a focused link only until most of it shows, and cuts its ring. Chromium centers it.
for (const [width, open, names] of [
  [1280, null, ['sidebar', 'toc']],
  [375, 'On this page', ['toc-compact__panel']],
  [375, 'Menu', ['mobile-nav__panel']],
  [1280, 'Search', ['search__body']],
] as const) {
  test(`a list that scrolls keeps the ring whole and is no Tab stop: ${names.join(', ')}`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 500, width });
    await openPage(page, 'docs/components/input-number/');
    if (open === 'Menu') {
      await page.getByRole('button', { name: open }).click();
    } else if (open === 'Search') {
      await page
        .getByRole('banner')
        .getByRole('button', { name: /search/i })
        .click();
      await page.keyboard.type('button');
      await expect(page.locator('.search__option').nth(10)).toBeAttached();
    } else if (open) {
      await page.locator('.toc-compact__summary').click();
    }

    const lists = await page.evaluate(readScrollingLists);

    for (const name of names) {
      expect(lists.map((list) => list.name)).toContain(name);
    }
    expect(lists.filter(({ padded, tabStop }) => !padded || tabStop)).toEqual([]);
  });
}

test('the index of the page follows it after a press on its title', async ({ page }) => {
  await page.setViewportSize({ height: 500, width: 1280 });
  await openPage(page, 'docs/components/input-number/');
  const index = page.locator('.toc');

  await page.locator('#toc-title').click();
  await page.mouse.move(400, 300);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  await expect.poll(() => index.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});

test('the page stays where it was when the focus goes to the header', async ({ page }) => {
  await openPage(page, 'docs/components/button/');
  await page.evaluate(() => window.scrollTo(0, 2000));

  const search = page.getByRole('banner').getByRole('button', { name: /search/i });
  await search.click();
  await page.keyboard.press('Escape');
  await expect(search).toBeFocused();
  await page.keyboard.press('Shift+Tab');

  expect(await page.evaluate(() => window.scrollY)).toBe(2000);
});

test('the mobile menu shows the focus on every Tab stop, in both directions', async ({ page }) => {
  await page.setViewportSize({ height: 500, width: 375 });
  await openPage(page, 'docs/components/input-number/');
  await page.getByRole('button', { name: 'Menu' }).press('Enter');
  await page.evaluate(markOutlined);
  const links = page.getByRole('navigation', { name: 'Documentation' }).getByRole('link');
  const count = await links.count();
  const problems: string[] = [];

  for (const [first, key] of [
    [links.first(), 'Tab'],
    [links.last(), 'Shift+Tab'],
  ] as const) {
    await first.focus();
    for (let stop = 1; stop < count; stop++) {
      await page.keyboard.press(key);
      const focus = await page.evaluate(readFocus);
      if (focus?.problem) {
        problems.push(`${key}: ${focus.problem}`);
      }
    }
  }

  expect(count).toBeGreaterThan(10);
  expect(problems).toEqual([]);
});
