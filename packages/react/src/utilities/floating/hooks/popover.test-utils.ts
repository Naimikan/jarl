import { act } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

/**
 * Lets the elements that are closing with no exit animation finish. They do it on a microtask: a test
 * that ends before it leaves React updating outside `act()`.
 */
export const finishClosing = (): Promise<void> => act(async () => {});

/**
 * happy-dom has no Popover API, and its dialogs never match `:modal`. While a test runs, `showPopover`
 * and `hidePopover` keep the shown state on the element and `:popover-open` matches it, and a dialog
 * opened with `showModal` matches `:modal` until it closes, as in the browser. Out of the document, a
 * popover is not shown, and showing it throws. Call it at the top of a test file.
 */
export const stubPopoverApi = (): void => {
  const shown = new WeakSet<Element>();
  const modal = new WeakSet<Element>();
  const originalMatches = Element.prototype.matches;
  const originalShowModal = HTMLDialogElement.prototype.showModal;
  const originalClose = HTMLDialogElement.prototype.close;
  // Kept for when happy-dom has the API: the stub must put it back, not delete it.
  const originalShow = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'showPopover');
  const originalHide = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidePopover');

  const restore = (name: 'hidePopover' | 'showPopover', original?: PropertyDescriptor) => {
    if (original) {
      Object.defineProperty(HTMLElement.prototype, name, original);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, name);
    }
  };

  beforeEach(() => {
    HTMLElement.prototype.showPopover = function showPopover() {
      if (!this.isConnected) {
        throw new DOMException('Invalid on disconnected popover elements.', 'InvalidStateError');
      }

      shown.add(this);
    };
    HTMLElement.prototype.hidePopover = function hidePopover() {
      shown.delete(this);
    };
    HTMLDialogElement.prototype.showModal = function showModal() {
      originalShowModal.call(this);
      modal.add(this);
    };
    HTMLDialogElement.prototype.close = function close(returnValue?: string) {
      modal.delete(this);
      originalClose.call(this, returnValue);
    };
    const matchesOne = (element: Element, selector: string) => {
      if (selector === ':popover-open') {
        return element.isConnected && shown.has(element);
      }

      if (selector === ':modal') {
        return modal.has(element);
      }

      return originalMatches.call(element, selector);
    };

    Element.prototype.matches = function matches(this: Element, selector: string) {
      // Split only the lists of these two: a comma can also be inside `:is()`.
      return /:popover-open|:modal/.test(selector)
        ? selector.split(',').some((each) => matchesOne(this, each.trim()))
        : originalMatches.call(this, selector);
    } as typeof originalMatches;
  });

  afterEach(() => {
    Element.prototype.matches = originalMatches;
    HTMLDialogElement.prototype.showModal = originalShowModal;
    HTMLDialogElement.prototype.close = originalClose;
    restore('showPopover', originalShow);
    restore('hidePopover', originalHide);
  });
};
