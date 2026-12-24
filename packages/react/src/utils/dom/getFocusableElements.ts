const FOCUSABLE = [
  'a[href]',
  'button',
  'textarea',
  'input:not([type="hidden"])',
  'select',
  '[tabindex]:not([tabindex^="-"])',
  '[contenteditable]:not([contenteditable="false"])',
  'details > summary',
  'audio[controls]',
  'video[controls]',
  'iframe',
].join(',');

/** Every element inside, in the order Tab follows: into open shadow roots, and what each slot shows. */
export const getComposedDescendants = (root: Element): HTMLElement[] => {
  const assigned = (root as HTMLSlotElement).assignedElements?.() ?? [];
  const children = root.shadowRoot?.children ?? (assigned.length > 0 ? assigned : root.children);

  return Array.from(children).flatMap((child) => [
    child as HTMLElement,
    ...getComposedDescendants(child),
  ]);
};

// `:disabled` also matches the controls of a disabled `<fieldset>`.
export const isFocusable = (element: Element): boolean =>
  element.matches(FOCUSABLE) && !element.matches('[disabled], :disabled');

export const getFocusableElements = (rootElement?: HTMLElement | null): HTMLElement[] =>
  getComposedDescendants(rootElement ?? document.body).filter(isFocusable);
