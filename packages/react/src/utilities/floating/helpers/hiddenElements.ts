import { containsComposed, getComposedParent } from '@/utils/dom/containsComposed';

/** An element on screen, placed next to a trigger. */
interface Anchored {
  element: HTMLElement;
  /** Whether an element that holds the trigger, but not this one, is hidden. */
  onHiddenChange: (hidden: boolean) => void;
  /** That hidden element has closed. */
  onParentClose: () => void;
  trigger: HTMLElement;
}

interface HiddenElements {
  anchored: Set<Anchored>;
  /**
   * The elements hidden because a scroll container clips their trigger, or with the one their trigger is
   * in. One that closes stays here until it opens in view: what was opened from it has nowhere to be.
   */
  hidden: WeakSet<Node>;
}

// Shared by every copy of Jarl on the page, like the layer stack: each one may open one of the elements.
const HIDDEN_KEY = Symbol.for('jarl.hidden.v1');

const getHiddenElements = (): HiddenElements => {
  const host = globalThis as typeof globalThis & { [HIDDEN_KEY]?: HiddenElements };

  host[HIDDEN_KEY] ??= { anchored: new Set(), hidden: new WeakSet() };

  return host[HIDDEN_KEY];
};

/**
 * Whether the trigger is inside a hidden element that the anchored one is not in. One that is inside in
 * the DOM inherits `visibility`, and the layer stack closes it.
 */
export const isParentHidden = (trigger: HTMLElement, element: HTMLElement): boolean => {
  const { hidden } = getHiddenElements();
  let node: Node | null = trigger;

  while (node && !(hidden.has(node) && !containsComposed(node, element))) {
    node = getComposedParent(node);
  }

  return node !== null;
};

/**
 * Hides an element, rendered in a portal, while the one its trigger is in is hidden. Returns the function
 * that stops it.
 */
export const hideWithParent = (anchored: Anchored): (() => void) => {
  const all = getHiddenElements().anchored;

  all.add(anchored);
  anchored.onHiddenChange(isParentHidden(anchored.trigger, anchored.element));

  return () => {
    all.delete(anchored);
  };
};

/**
 * Notes whether an element is hidden, for those opened from inside it but rendered in a portal: they hide
 * with it, and close if it closes while hidden.
 */
export const setHidden = (parent: HTMLElement, isHidden: boolean, isOpen: boolean): void => {
  const { anchored, hidden } = getHiddenElements();

  if (isHidden) {
    hidden.add(parent);
  } else if (!hidden.delete(parent)) {
    return;
  }

  for (const { element, onHiddenChange, onParentClose, trigger } of [...anchored]) {
    if (containsComposed(parent, trigger) && !containsComposed(parent, element)) {
      onHiddenChange(isParentHidden(trigger, element));

      if (!isOpen) {
        onParentClose();
      }
    }
  }
};

/** Whether the node is in the element, or in one opened from inside it but rendered in a portal. */
export const containsOpened = (
  parent: HTMLElement,
  node: Node | null,
  anchored: Anchored[] = [...getHiddenElements().anchored],
): boolean =>
  containsComposed(parent, node) ||
  anchored.some(
    (each) =>
      containsComposed(each.element, node) &&
      containsOpened(
        parent,
        each.trigger,
        anchored.filter((other) => other !== each),
      ),
  );
