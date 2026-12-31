import { findOpen } from './findOpen';

/** The `<select>` whose list is open. */
export const getOpenSelect = (document: Document): HTMLSelectElement | null =>
  // A browser without `:open` has no `appearance: base-select` either.
  findOpen(document, 'select:open');

/**
 * No method closes the list of a `<select>` with `appearance: base-select`, which stays open when a
 * script moves the focus. Showing a popover does: the browser closes the `auto` ones it is not inside.
 */
export const closeSelect = (select: HTMLSelectElement): void => {
  const popover = select.ownerDocument.createElement('div');

  popover.popover = 'auto';
  // In another slot than the select, or in none, it is not inside the popover around them.
  popover.slot = select.slot;
  select.after(popover);
  popover.showPopover();
  popover.remove();
};
