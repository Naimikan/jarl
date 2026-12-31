import { getActiveElement } from './getActiveElement';

/**
 * The `<select>` whose list is open: the one with the focus, on itself or on an option, or one that lost it,
 * as after a right click on a text. A list hidden with a layer that has closed does not count, nor one
 * behind a modal, both still open for the browser.
 */
export const getOpenSelect = (document: Document): HTMLSelectElement | null => {
  try {
    return (
      getActiveElement(document)?.closest<HTMLSelectElement>('select:open') ??
      Array.from(document.querySelectorAll<HTMLSelectElement>('select:open')).find(
        (select) => select.checkVisibility() && !select.closest('[inert]'),
      ) ??
      null
    );
  } catch {
    // `:open` is not valid in every browser. Those without it have no `appearance: base-select` either.
    return null;
  }
};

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
