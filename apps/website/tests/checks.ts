import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** When the page scrolls sideways, what sticks out of it. */
export const findOverflow = () => {
  const { clientWidth, scrollWidth } = document.documentElement;

  if (scrollWidth <= clientWidth) {
    return [];
  }

  const isClipped = (element: Element) => {
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      if (parent !== document.body && getComputedStyle(parent).overflowX !== 'visible') {
        return true;
      }
    }
    return false;
  };

  const elements = [...document.body.querySelectorAll('*')]
    .filter((element) => element.getBoundingClientRect().right > clientWidth && !isClipped(element))
    .map((element) => `<${element.localName} class="${element.getAttribute('class') ?? ''}">`);

  return [`${scrollWidth - clientWidth}px too wide`, ...elements];
};

/** The text spacing of WCAG 1.4.12, which may not cut anything. */
export const TEXT_SPACING = `* {
  letter-spacing: 0.12em !important;
  line-height: 1.5 !important;
  word-spacing: 0.16em !important;
}`;

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

export const expectNoViolations = async (page: Page) => {
  const { incomplete, violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();

  expect(
    violations.map(({ help, id, nodes }) => ({
      help,
      id,
      targets: nodes.map((node) => node.target.join(' ')),
    })),
  ).toEqual([]);

  // Under a large pseudo-element with a background, axe skips the contrast of all the text and reports no
  // violation. The header has one on purpose, for its blur.
  const unchecked = incomplete
    .filter(({ id }) => id === 'color-contrast')
    .flatMap(({ nodes }) => nodes)
    .filter(({ any }) => any.some(({ data }) => data?.messageKey === 'pseudoContent'))
    .map(({ target }) => target.join(' '));
  const outsideHeader = await page.evaluate(
    (selectors) =>
      selectors.filter((selector) => !document.querySelector(selector)?.closest('.header')),
    unchecked,
  );

  expect(outsideHeader, 'text whose contrast axe could not check').toEqual([]);
};
