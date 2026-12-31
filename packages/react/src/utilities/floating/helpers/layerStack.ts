/**
 * The stack of open floating layers, shared by every copy of Jarl on the page: in a microfrontend
 * setup each application may bundle its own copy, and "the layer on top" must be the same for all of
 * them. The registry lives on `globalThis` under a `Symbol.for` key; copies only meet through the
 * versioned shape below, so a change to it needs a new key.
 */

import { containsComposed } from '@/utils/dom/containsComposed';
import { closeDateField, getOpenDateField } from '@/utils/dom/openDateField';
import { getOpenSelect } from '@/utils/dom/openSelect';

import { placeInOrder } from './placeInOrder';

/** What a user does to close the top layer. */
export type UserDismissReason = 'escape' | 'outside-press';

/** `parent-close`: a layer that contains this one in the DOM has closed. */
export type DismissReason = UserDismissReason | 'parent-close';

export interface Layer {
  /**
   * Whether the event happened inside the layer: its element, its trigger, and for a press, what its
   * `closeOnOutsidePress` function turns down.
   */
  contains: (path: EventTarget[], event: Event) => boolean;
  /**
   * Asks the layer to close. It may decline, from `onOpenChange`: the layer stays, and the press still
   * reaches the layers below. A layer that is not dismissable blocks them instead.
   */
  dismiss: (reason: DismissReason, event?: Event) => void;
  /** The floating element. A layer whose element is inside another one closes with it. */
  element: Element;
  isDismissable: (reason: UserDismissReason) => boolean;
  /** Whether it is still open. When the layer is removed and it is, its component has unmounted. */
  isOpen: () => boolean;
  /**
   * Whether the layer only shows while the pointer or the focus is on something, as a tooltip does. A
   * press outside the layers below closes them too, and a press on its trigger is not inside it.
   */
  isTransient: () => boolean;
  /** Whether the rest of the page is inert while the layer is open. */
  modal: boolean;
}

interface Registry {
  layers: Layer[];
  /**
   * Removes the listeners of each document that has an open layer, the page's or an iframe's,
   * whichever copy installed them.
   */
  listeners: Map<Document, () => void>;
  /** Open modal elements, the one on top last. Only the last one keeps the rest of the page inert. */
  modals: Element[];
  /** Takes `inert` off what the current modal made inert. Set while a modal is open. */
  releaseInert: (() => void) | null;
  /** Layers that keep the page from scrolling. The page scrolls again when the last one lets go. */
  scrollLocks: number;
  /** Gives the page its scroll back. Set while `scrollLocks` is above zero. */
  unlockScroll: (() => void) | null;
}

const REGISTRY_KEY = Symbol.for('jarl.layers.v1');

const getRegistry = (): Registry => {
  const host = globalThis as typeof globalThis & { [REGISTRY_KEY]?: Registry };

  host[REGISTRY_KEY] ??= {
    layers: [],
    listeners: new Map(),
    modals: [],
    releaseInert: null,
    scrollLocks: 0,
    unlockScroll: null,
  };

  return host[REGISTRY_KEY];
};

const top = (registry: Registry): Layer | undefined => registry.layers[registry.layers.length - 1];

// Whether a dialog or popover that Jarl did not open is above the top layer, so Escape is the browser's
// or its library's to handle. A modal `<dialog>` makes everything outside it inert, so a layer outside
// one is below it, wherever the focus is: a click on its text leaves the focus on the body. A popover is
// above when it holds the focus, unless the layer is rendered inside it, the focus is on the layer or its
// trigger, or the layer only shows on hover or focus, as a tooltip. The tag name leaves out fullscreen
// elements, which also match `:modal`. Where a browser or a test DOM has no modal dialogs or no Popover
// API, the matching selector may not be valid.
const isBelowForeignLayer = (
  registry: Registry,
  layer: Layer,
  event: Event,
  document: Document,
): boolean => {
  const path = event.composedPath();
  const isForeign = (element: Element) =>
    !(
      registry.layers.some((each) => each.element === element) ||
      containsComposed(element, layer.element)
    );

  if (
    typeof globalThis.HTMLDialogElement?.prototype.showModal === 'function' &&
    [...document.querySelectorAll('dialog'), ...path].some(
      (target) =>
        (target as Element).localName === 'dialog' &&
        (target as Element).matches(':modal') &&
        isForeign(target as Element),
    )
  ) {
    return true;
  }

  const index =
    typeof HTMLElement.prototype.showPopover === 'function'
      ? path.findIndex((target) => (target as Element).matches?.(':popover-open'))
      : -1;
  const popover = path[index] as Element | undefined;

  return (
    !!popover &&
    !layer.isTransient() &&
    isForeign(popover) &&
    !layer.contains(path.slice(0, index), event)
  );
};

const installListeners = (registry: Registry, document: Document): (() => void) => {
  // The layers a press closes, from the top down: every layer it is outside of, as the browser's light
  // dismiss of popovers does, down to the first one it is inside. A press inside a transient layer does
  // not count, so a tooltip on top does not keep a menu below it open. A modal closes alone, one press
  // per dialog: a press outside a layer on top of it stops there, and nothing goes past it, since the
  // page under it is inert.
  const outsideOf = (event: Event): Layer[] => {
    const path = event.composedPath();
    const outside: Layer[] = [];

    for (const layer of registry.layers.slice().reverse()) {
      if (layer.contains(path, event)) {
        if (layer.isTransient()) {
          continue;
        }

        break;
      }

      if (layer.modal && outside.some((each) => !each.isTransient())) {
        break;
      }

      outside.push(layer);

      if (layer.modal) {
        break;
      }
    }

    return outside;
  };

  // A press closes a layer when it ends, and only if it started outside it too (WCAG 2.5.2, pointer
  // cancellation): moving back in before releasing cancels it, a text selection dragged out of the
  // layer keeps it open, and a touch that scrolls ends in `pointercancel`. It is decided on
  // `pointerup` rather than `click`, whose target is the element both ends share.
  let pressStart: Layer[] = [];
  // The `<select>` whose list closes with the press.
  let pressedSelect: HTMLSelectElement | null = null;

  const onPointerDown = (event: PointerEvent) => {
    const outside = outsideOf(event);

    // Only the main button presses: a right click opens the context menu and closes nothing.
    pressStart = event.button === 0 ? outside : [];
    pressedSelect = null;

    if (!outside.some((layer) => layer.modal)) {
      return;
    }

    // The page behind a modal is inert: the press must not move focus to it either, which would undo
    // focus going back to the trigger.
    event.preventDefault();

    // The browser closes an open list with this press, so the modal stays, as below a layer on top of it.
    if (event.button === 0) {
      pressedSelect = getOpenSelect(document);
    }

    if (pressedSelect) {
      pressStart = pressStart.filter((layer) => !layer.modal);
    }
  };

  const onPointerCancel = () => {
    pressStart = [];
    pressedSelect = null;
  };

  const onPointerUp = (event: PointerEvent) => {
    const started = pressStart;

    // The focus would be lost with the option that has it. Not before the press ends: a touch that scrolls
    // leaves the list open, and its keys need the focus on an option.
    pressedSelect?.focus({ preventScroll: true });
    pressStart = [];
    pressedSelect = null;

    const modals: Element[] = [];

    for (const layer of outsideOf(event)) {
      if (!(started.includes(layer) && layer.isDismissable('outside-press'))) {
        break;
      }

      layer.dismiss('outside-press', event);

      if (layer.modal) {
        modals.push(layer.element);
      }
    }

    if (modals.length > 0) {
      dropNextClick(document, modals);
    }
  };

  // Bubble phase, so a widget inside the layer that handles Escape itself (a combobox clearing its
  // text) can call `preventDefault()` and keep the layer open. The browser closes the open list of
  // a `<select>` with the same key, unless it is prevented.
  const onKeyDown = (event: KeyboardEvent) => {
    const layer = top(registry);

    // During IME composition, Escape cancels the text being composed.
    if (
      event.key !== 'Escape' ||
      event.isComposing ||
      event.defaultPrevented ||
      !layer?.isDismissable('escape') ||
      getOpenSelect(document) ||
      isBelowForeignLayer(registry, layer, event, document)
    ) {
      return;
    }

    const field = getOpenDateField(document);

    // Safari may leave the calendar open with this key, and Firefox closes it unless it is prevented.
    if (field && !closeDateField(field)) {
      return;
    }

    event.preventDefault();

    if (!field) {
      layer.dismiss('escape', event);
    }
  };

  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('pointercancel', onPointerCancel, true);
  document.addEventListener('pointerup', onPointerUp, true);
  document.addEventListener('keydown', onKeyDown);

  return () => {
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('pointercancel', onPointerCancel, true);
    document.removeEventListener('pointerup', onPointerUp, true);
    document.removeEventListener('keydown', onKeyDown);
  };
};

/**
 * Puts a layer on top of the stack, with the layers inside it above. Escape only reaches the layer on
 * top, so it closes layers one at a time, from the top down; a press closes every layer it is outside
 * of, from the top down. Returns the function that removes it.
 */
export const pushLayer = (layer: Layer): (() => void) => {
  const registry = getRegistry();

  const document = layer.element.ownerDocument;

  placeInOrder(registry.layers, layer, (each) => each.element);

  if (!registry.listeners.has(document)) {
    registry.listeners.set(document, installListeners(registry, document));
  }

  return () => {
    const index = registry.layers.indexOf(layer);

    if (index === -1) {
      return;
    }

    registry.layers.splice(index, 1);

    // A layer inside this one would stay open but unseen, hidden with its parent, and the next Escape
    // would close it with nothing visible happening. Close those too, top first. On unmount, the
    // layers inside unmount with it.
    if (!layer.isOpen()) {
      for (const above of registry.layers.slice(index).reverse()) {
        if (containsComposed(layer.element, above.element)) {
          above.dismiss('parent-close');
        }
      }
    }

    if (!registry.layers.some((each) => each.element.ownerDocument === document)) {
      registry.listeners.get(document)?.();
      registry.listeners.delete(document);
    }
  };
};

const KEEP_ACTIVE = new Set(['LINK', 'META', 'SCRIPT', 'STYLE', 'TEMPLATE']);
const LIVE_ROLES = new Set(['alert', 'log', 'status']);

const isLiveRegion = (element: Element) =>
  element.hasAttribute('aria-live') || LIVE_ROLES.has(element.getAttribute('role') ?? '');

// Every sibling of the element and of each of its ancestors, from `<body>` down and into shadow roots:
// the whole page but the element. Live regions that are such a sibling stay active, so a toast
// container next to the app is still announced.
const makeOthersInert = (element: Element): (() => void) => {
  const changed: HTMLElement[] = [];

  const visit = (container: Element | ShadowRoot) => {
    for (const child of Array.from(container.children)) {
      if (child === element) {
        continue;
      }

      if (containsComposed(child, element)) {
        visit(child);

        if (child.shadowRoot) {
          visit(child.shadowRoot);
        }
      } else if (
        // Not `instanceof`: the elements of an iframe come from another realm. SVG has no `inert`.
        'inert' in child &&
        !child.inert &&
        !KEEP_ACTIVE.has(child.tagName) &&
        !isLiveRegion(child)
      ) {
        child.inert = true;
        changed.push(child as HTMLElement);
      }
    }
  };

  if (element.isConnected) {
    visit(element.ownerDocument.body);
  }

  return () => {
    for (const each of changed) {
      // One that is closing at the same time is inert on its own account until it is hidden.
      if (!each.matches('[data-ending-style][data-state="closed"]')) {
        each.inert = false;
      }
    }
  };
};

const applyInert = (registry: Registry) => {
  registry.releaseInert?.();

  const modal = registry.modals[registry.modals.length - 1];

  registry.releaseInert = modal ? makeOthersInert(modal) : null;
};

/**
 * Makes everything on the page but the element inert, until the returned function is called. With
 * several modals open, in any copy of Jarl, the one on top is the one that stays active, also
 * when it is not inside the previous one in the DOM. An element already there keeps its place.
 */
export const pushModal = (element: Element): (() => void) => {
  const registry = getRegistry();

  if (!registry.modals.includes(element)) {
    placeInOrder(registry.modals, element, (each) => each);
    applyInert(registry);
  }

  return () => {
    const index = registry.modals.indexOf(element);

    if (index !== -1) {
      registry.modals.splice(index, 1);
      applyInert(registry);
    }
  };
};

/**
 * Drops the `click` that ends the press which closed a modal. After a tap the browser fires it once the
 * page is no longer inert, so it would land on whatever lay under the backdrop. Set up apart from the
 * stack's listeners, which go away with the last layer. A modal the consumer kept open keeps its click.
 */
const dropNextClick = (document: Document, modals: Element[]): void => {
  const stop = () => {
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('pointerdown', stop, true);
    document.removeEventListener('keydown', stop, true);
  };
  const onClick = (event: MouseEvent) => {
    stop();

    // One that is only rendered while it is open leaves the document with the attribute as it was.
    const isClosed = (modal: Element) =>
      !modal.isConnected || modal.getAttribute('data-state') !== 'open';

    // A click from the keyboard (`detail` 0) is not the one the press makes.
    if (event.detail > 0 && modals.some(isClosed)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  document.addEventListener('click', onClick, true);
  document.addEventListener('pointerdown', stop, true);
  document.addEventListener('keydown', stop, true);
};

// Set on the root while the page is locked, for fixed elements of the page that must not move.
const SCROLLBAR_WIDTH = '--jarl-scrollbar-width';

// Each axis apart: with only one set inline, the shorthand reads as empty. A value that is no longer the
// one set here belongs to another library that locks the page too.
const setOverflow = ({ style }: HTMLElement, value: string): (() => void) => {
  const { overflow, overflowX, overflowY } = style;

  style.overflow = value;

  return () => {
    if (style.overflow === value) {
      style.overflow = overflow;
      style.overflowX = overflowX;
      style.overflowY = overflowY;
    }
  };
};

/**
 * Keeps the page from scrolling until the returned function is called. Locks from several layers, in
 * any copy of Jarl, are counted: the page scrolls again when the last one is released. Only the
 * document scrolls less: scroll containers, the floating element included, still scroll.
 */
export const lockDocumentScroll = (document: Document): (() => void) => {
  const registry = getRegistry();

  registry.scrollLocks += 1;

  if (registry.scrollLocks === 1) {
    const root = document.documentElement;
    const { body } = document;
    const view = document.defaultView;
    const rootStyle = view?.getComputedStyle(root);
    const bodyStyle = view?.getComputedStyle(body);
    // While the root is `visible`, the browser scrolls the page with the overflow of the body. Hiding the
    // root makes that body a scroll container of its own: one as tall as the window would take the
    // scroll, and the page would jump to the top. A body that has scrolled is already one.
    const fromBody =
      rootStyle?.overflow === 'visible' &&
      bodyStyle?.overflow !== 'visible' &&
      body.scrollTop === 0;
    // With a stable gutter the page keeps the room of the scrollbar, though `clientWidth` grows.
    const scrollbar =
      view === null || rootStyle?.scrollbarGutter?.includes('stable')
        ? 0
        : view.innerWidth - root.clientWidth;
    const { paddingLeft, paddingRight } = body.style;
    const width = root.style.getPropertyValue(SCROLLBAR_WIDTH);
    const left = root.getBoundingClientRect().left;

    const restoreRoot = setOverflow(root, 'hidden');
    const restoreBody = fromBody ? setOverflow(body, 'visible') : undefined;

    // Padding takes the room the scrollbar leaves, so the content does not move sideways.
    // `scrollbar-gutter` would keep it too, but outside the viewport, where the backdrop and
    // fixed elements do not reach. The root moves only when the scrollbar was on its left.
    if (scrollbar > 0 && bodyStyle !== undefined) {
      const side = root.getBoundingClientRect().left === left ? 'paddingRight' : 'paddingLeft';

      body.style[side] = `${(Number.parseFloat(bodyStyle[side]) || 0) + scrollbar}px`;
      root.style.setProperty(SCROLLBAR_WIDTH, `${scrollbar}px`);
    }

    registry.unlockScroll = () => {
      restoreRoot();
      restoreBody?.();
      body.style.paddingLeft = paddingLeft;
      body.style.paddingRight = paddingRight;
      root.style.setProperty(SCROLLBAR_WIDTH, width);
    };
  }

  let released = false;

  return () => {
    if (released) {
      return;
    }

    released = true;
    registry.scrollLocks -= 1;

    if (registry.scrollLocks === 0) {
      registry.unlockScroll?.();
      registry.unlockScroll = null;
    }
  };
};
