import { afterEach, beforeEach } from 'vitest';

/**
 * happy-dom has no Popover API. While a test runs, `showPopover` and `hidePopover` keep the shown state
 * on the element and `:popover-open` matches it, as in the browser. Call it at the top of a test file.
 */
export const stubPopoverApi = (): void => {
  const shown = new WeakSet<Element>();
  const originalMatches = Element.prototype.matches;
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
      shown.add(this);
    };
    HTMLElement.prototype.hidePopover = function hidePopover() {
      shown.delete(this);
    };
    Element.prototype.matches = function matches(this: Element, selector: string) {
      return selector === ':popover-open' ? shown.has(this) : originalMatches.call(this, selector);
    } as typeof originalMatches;
  });

  afterEach(() => {
    Element.prototype.matches = originalMatches;
    restore('showPopover', originalShow);
    restore('hidePopover', originalHide);
  });
};
