/** The focused element, looking inside shadow roots. */
export const getActiveElement = (root: Document | ShadowRoot): Element | null => {
  const active = root.activeElement;

  return active?.shadowRoot ? (getActiveElement(active.shadowRoot) ?? active) : active;
};
