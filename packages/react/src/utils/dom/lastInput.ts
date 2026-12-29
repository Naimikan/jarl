import { getActiveElement } from './getActiveElement';

export interface Press {
  /** When, for `performance.now()`. */
  at: number;
  /** Its place among the presses and the keys: two of them can share the same time. */
  order: number;
}

interface ArrowKey {
  /** What had the focus when it went down. */
  from: Element | null;
  order: number;
}

interface Watched {
  /** The arrow key that is down. */
  arrow: ArrowKey | undefined;
  /** Adds or removes the listeners. */
  toggle: (method: 'addEventListener' | 'removeEventListener') => void;
  watchers: number;
}

const documents = /* @__PURE__ */ new WeakMap<Document, Watched>();

let order = 0;
let lastKeyOrder = 0;
let lastPress: Press | undefined;

/** The next place in the order of the presses and the keys. */
export const nextOrder = (): number => {
  order += 1;

  return order;
};

/** The last press in any of the documents watched. */
export const getLastPress = (): Press | undefined => lastPress;

/** The place of the last key in any of the documents watched. */
export const getLastKeyOrder = (): number => lastKeyOrder;

/** The arrow key that is down in a document. */
export const getArrowKey = (ownerDocument: Document): ArrowKey | undefined =>
  documents.get(ownerDocument)?.arrow;

const create = (ownerDocument: Document): Watched => {
  const onKeyDown = (event: KeyboardEvent) => {
    lastKeyOrder = nextOrder();
    // Chrome's autofill sends a `keydown` with no `key`.
    watched.arrow = /^Arrow/.test(event.key)
      ? { from: getActiveElement(ownerDocument), order: lastKeyOrder }
      : undefined;
  };
  const onArrowEnd = () => {
    watched.arrow = undefined;
  };
  const onPress = () => {
    lastPress = { at: performance.now(), order: nextOrder() };
    onArrowEnd();
  };
  const watched: Watched = {
    arrow: undefined,
    toggle: (method) => {
      onArrowEnd();
      ownerDocument[method]('keydown', onKeyDown as EventListener, true);
      ownerDocument[method]('keyup', onArrowEnd, true);
      ownerDocument[method]('pointerdown', onPress, true);
      // The click comes with it, however long the press was.
      ownerDocument[method]('pointerup', onPress, true);
      // The `keyup` goes to the window that takes the focus.
      ownerDocument.defaultView?.[method]('blur', onArrowEnd);
    },
    watchers: 0,
  };

  return watched;
};

/**
 * Keeps the last press and the arrow key up to date until the function it returns is called. Everything that
 * watches a document shares the same listeners: a page may have hundreds of tooltips.
 */
export const watchLastInput = (ownerDocument: Document): (() => void) => {
  const watched = documents.get(ownerDocument) ?? create(ownerDocument);

  documents.set(ownerDocument, watched);

  if (watched.watchers === 0) {
    watched.toggle('addEventListener');
  }

  watched.watchers += 1;

  return () => {
    watched.watchers -= 1;

    if (watched.watchers === 0) {
      watched.toggle('removeEventListener');
    }
  };
};
