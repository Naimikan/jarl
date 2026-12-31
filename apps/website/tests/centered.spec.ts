import { expect, test } from '@playwright/test';

import { openPage, PAGES, pageName } from './pages';

/** The examples that start with these words keep room at one side, for the text or the field that they show later. */
const WITH_ROOM: Record<string, string[]> = {
  'docs/components/radio/': ['Delivery', 'How did you find us?'],
  'docs/components/switch/': ['Weekly digest'],
};

/** The examples whose content, as people see it, is not in the middle of its box. */
const findOffCenter = () => {
  /** The left and the right of what is painted: the texts, the controls and the boxes with a border or a background. */
  const paintedIn = (box: Element) => {
    const rects: DOMRect[] = [];
    const nodes = document.createTreeWalker(box, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);

    while (nodes.nextNode()) {
      const node = nodes.currentNode;
      const element = node instanceof Element ? node : node.parentElement;

      if (
        !element?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
        element.closest('option, optgroup, .visually-hidden')
      ) {
        continue;
      }
      if (node === element) {
        const { backgroundColor, borderLeftWidth } = getComputedStyle(element);

        if (
          element.matches('button, img, input, select, svg, textarea') ||
          borderLeftWidth !== '0px' ||
          backgroundColor !== 'rgba(0, 0, 0, 0)'
        ) {
          rects.push(element.getBoundingClientRect());
        }
      } else if (node.nodeValue?.trim()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        rects.push(...range.getClientRects());
      }
    }

    // Not a native control hidden under the one that is drawn.
    const shown = rects.filter(({ width }) => width > 1);

    return {
      left: Math.min(...shown.map(({ left }) => left)),
      right: Math.max(...shown.map(({ right }) => right)),
    };
  };

  return (
    [...document.querySelectorAll('.example__preview')]
      .filter((box) => box.checkVisibility())
      .map((box) => {
        const { left, right } = box.getBoundingClientRect();
        const painted = paintedIn(box);

        return {
          offset: Math.round((painted.left + painted.right - left - right) / 2),
          text: box.textContent?.trim().slice(0, 40) ?? '',
        };
      })
      // The end of a line of text is not always at the end of its box. With nothing painted, it is `NaN`.
      .filter(({ offset }) => !(Math.abs(offset) <= 8))
  );
};

for (const path of PAGES.filter((page) => page.startsWith('docs/'))) {
  test(`${pageName(path)} has its examples in the middle of their boxes`, async ({ page }) => {
    await openPage(page, path);
    await page.evaluate(() => document.fonts.ready);

    const withRoom = WITH_ROOM[path] ?? [];
    const offCenter = await page.evaluate(findOffCenter);

    expect(
      offCenter.filter(({ text }) => !withRoom.some((start) => text.startsWith(start))),
    ).toEqual([]);
    expect(
      withRoom.filter((start) => !offCenter.some(({ text }) => text.startsWith(start))),
      'examples in `WITH_ROOM` that do not need to be there',
    ).toEqual([]);
  });
}
