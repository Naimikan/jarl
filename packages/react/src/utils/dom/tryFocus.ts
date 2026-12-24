/** Focuses an element. Returns whether it took the focus: a hidden, inert or disabled one does not. */
export const tryFocus = (element: HTMLElement): boolean => {
  element.focus();

  // Not `:focus`, which does not match while the window itself has no focus.
  return (element.getRootNode() as Document | ShadowRoot).activeElement === element;
};
