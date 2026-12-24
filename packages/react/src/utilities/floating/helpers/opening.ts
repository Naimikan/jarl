import { containsComposed, getComposedParent } from '@/utils/dom/containsComposed';

import { placeInOrder } from './placeInOrder';

interface Opening {
  element: HTMLElement;
  /** Moves focus into the element. */
  start: () => void;
}

interface Openings {
  /** What had the focus before each element opened, or its trigger. */
  openers: WeakMap<Node, HTMLElement>;
  /** The elements that open in the current commit, the outer ones first. */
  pending: Opening[];
  /** The popovers in the top layer, in its order. */
  shown: HTMLElement[];
}

// Shared by every copy of Jarl on the page, like the layer stack: both have to agree on the order.
const OPENINGS_KEY = Symbol.for('jarl.openings.v1');

const getOpenings = (): Openings => {
  const host = globalThis as typeof globalThis & { [OPENINGS_KEY]?: Openings };

  host[OPENINGS_KEY] ??= { openers: new WeakMap(), pending: [], shown: [] };

  return host[OPENINGS_KEY];
};

/** Shows a popover in the top layer, below the ones inside it: the browser puts the last shown on top. */
export const showInOrder = (element: HTMLElement): void => {
  const openings = getOpenings();

  openings.shown = openings.shown.filter(
    (each) => each !== element && each.matches(':popover-open'),
  );
  element.showPopover();

  for (const inside of placeInOrder(openings.shown, element, (each) => each)) {
    inside.hidePopover();
    inside.showPopover();
  }
};

/** The innermost popover on screen that contains the node, other than the node itself. */
export const getShownAround = (node: Element): HTMLElement | undefined =>
  getOpenings()
    .shown.filter(
      (each) => each !== node && each.matches(':popover-open') && containsComposed(each, node),
    )
    .pop();

/** Notes what an element was opened from, for `getOpeners`. */
export const setOpener = (element: HTMLElement, opener: HTMLElement | null): void => {
  const { openers } = getOpenings();

  if (opener) {
    openers.set(element, opener);
  } else {
    openers.delete(element);
  }
};

/**
 * For an element that closes once the focus is in another one. When that one does not know what opened
 * it (the item of a menu that left the document in the same commit), it was opened from this one.
 */
export const passOpener = (element: HTMLElement, active: Element): void => {
  const { openers, shown } = getOpenings();
  const next = shown.filter((each) => containsComposed(each, active)).pop();

  if (next && next !== element && !openers.has(next)) {
    setOpener(next, openers.get(element) ?? null);
  }
};

/**
 * The node, the floating element it is in, what opened that one, and so on: where focus can go back to
 * when the node is hidden, as the item of a menu that has closed.
 */
export const getOpeners = (node: HTMLElement | null): HTMLElement[] => {
  const { openers } = getOpenings();
  const found: HTMLElement[] = [];
  let opener = node;

  while (opener && !found.includes(opener)) {
    found.push(opener);

    let holder: Node | null = opener;

    while (holder && !openers.has(holder)) {
      holder = getComposedParent(holder);
    }

    if (holder) {
      found.push(holder as HTMLElement);
    }

    opener = (holder && openers.get(holder)) ?? null;
  }

  return found;
};

/** Notes an element that opens in this commit, from a layout effect, for `startOpenings`. */
export const addOpening = (opening: Opening): void => {
  placeInOrder(getOpenings().pending, opening, ({ element }) => element);
};

/**
 * Starts every element that opens in this commit, the outer ones first, so focus ends in the one on top
 * and each one knows where it was before.
 */
export const startOpenings = (): void => {
  for (const { start } of getOpenings().pending.splice(0)) {
    start();
  }
};
