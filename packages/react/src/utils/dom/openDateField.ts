import { findOpen } from './findOpen';

// Not `color`: Firefox leaves it `:open` after its picker closes.
const OPEN_DATE_FIELD = 'input:is([type^=date], [type=time], [type=month], [type=week]):open';

/** The date or time `<input>` whose native calendar is open. */
export const getOpenDateField = (document: Document): HTMLInputElement | null =>
  findOpen(document, OPEN_DATE_FIELD);

/**
 * No method closes the calendar. Safari closes it when the field takes another `display`, for as long as one
 * layout, with no `blur` and the focus where it was. Not `none`, which starts the animations of the field
 * again. Returns whether it has closed: other browsers close it themselves, with an Escape that the page
 * does not get.
 */
export const closeDateField = (field: HTMLInputElement): boolean => {
  const { style } = field;
  const before = style.cssText;
  // With `allow-discrete`, a transition would keep the `display` of before.
  const still = `${before}; transition: none !important`;
  const { display } = getComputedStyle(field);
  // Still inline if it was: on a line of its own, a container scrolled to its end would lose its scroll.
  const other = `${display.startsWith('inline') ? 'inline-' : ''}${display.endsWith('flex') ? 'block' : 'flex'}`;

  for (const cssText of [`${still}; display: ${other} !important`, still]) {
    style.cssText = cssText;
    field.getBoundingClientRect();
  }

  style.cssText = before;

  return !field.matches(':open');
};
