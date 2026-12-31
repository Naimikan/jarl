import { getActiveElement } from './getActiveElement';

/**
 * The control whose native list or calendar is open: the one with the focus, on itself or on an option, or
 * one that lost it, as after a right click on a text. One hidden with a layer that has closed does not count,
 * nor one behind a modal, both still open for the browser.
 */
export const findOpen = <T extends HTMLElement>(document: Document, selector: string): T | null => {
  try {
    return (
      getActiveElement(document)?.closest<T>(selector) ??
      Array.from(document.querySelectorAll<T>(selector)).find(
        (control) => control.checkVisibility() && !control.closest('[inert]'),
      ) ??
      null
    );
  } catch {
    // `:open` is not valid in every browser.
    return null;
  }
};
