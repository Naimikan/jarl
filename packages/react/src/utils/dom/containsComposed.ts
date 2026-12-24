/** The parent in the flat tree: the slot that shows a light DOM node, or the host of a shadow root. */
export const getComposedParent = (node: Node): Node | null =>
  (node as Element).assignedSlot ?? node.parentNode ?? (node as ShadowRoot).host ?? null;

/**
 * `contains` along the flat tree, for elements inside web components: up through shadow hosts, and
 * through the slot that shows a light DOM node.
 */
export const containsComposed = (parent: Node, child: Node | null): boolean => {
  let node = child;

  while (node && node !== parent) {
    node = getComposedParent(node);
  }

  return node !== null;
};
