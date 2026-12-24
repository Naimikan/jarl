import { containsComposed } from '@/utils/dom/containsComposed';

import { placeInOrder } from './placeInOrder';

interface Opening {
  element: HTMLElement;
  /** Moves focus into the element. */
  start: () => void;
}

interface Openings {
  /** The elements that open in the current commit, the outer ones first. */
  pending: Opening[];
  /** The popovers in the top layer, in its order. */
  shown: HTMLElement[];
}

// Shared by every copy of Jarl on the page, like the layer stack: both have to agree on the order.
const OPENINGS_KEY = Symbol.for('jarl.openings.v1');

const getOpenings = (): Openings => {
  const host = globalThis as typeof globalThis & { [OPENINGS_KEY]?: Openings };

  host[OPENINGS_KEY] ??= { pending: [], shown: [] };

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
