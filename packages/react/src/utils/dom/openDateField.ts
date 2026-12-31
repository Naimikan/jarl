import { findOpen } from './findOpen';

// Not `color`: Firefox leaves it `:open` after its picker closes.
const OPEN_DATE_FIELD = 'input:is([type^=date], [type=time], [type=month], [type=week]):open';

/** The date or time `<input>` whose native calendar is open. */
export const getOpenDateField = (document: Document): HTMLInputElement | null =>
  findOpen(document, OPEN_DATE_FIELD);

/**
 * No method closes the calendar. Safari closes it when the field is not rendered, for as long as one layout,
 * with no `blur` and the focus where it was. Firefox does not: returns whether it has closed.
 */
export const closeDateField = (field: HTMLInputElement): boolean => {
  const { style } = field;
  const display = style.getPropertyValue('display');
  const priority = style.getPropertyPriority('display');

  style.setProperty('display', 'none', 'important');
  field.getBoundingClientRect();
  style.setProperty('display', display, priority);

  return !field.matches(':open');
};
