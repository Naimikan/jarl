/**
 * The stack of open floating layers, shared by every copy of Jarl on the page: in a microfrontend
 * setup each application may bundle its own copy, and "the layer on top" must be the same for all of
 * them. The registry lives on `globalThis` under a `Symbol.for` key; copies only meet through the
 * versioned shape below, so a change to it needs a new key.
 */

export type DismissReason = 'escape' | 'outside-press';

export interface Layer {
  /** Whether the event happened inside the layer: its element and, for anchored layers, the trigger. */
  contains: (path: EventTarget[]) => boolean;
  /** Asks the layer to close. It may decline: the layer stays and blocks the layers below. */
  dismiss: (reason: DismissReason, event: Event) => void;
  isDismissable: (reason: DismissReason) => boolean;
}

interface Registry {
  layers: Layer[];
  /** Removes the document listeners. Set while any layer is open, whichever copy installed them. */
  teardown: (() => void) | null;
}

const REGISTRY_KEY = Symbol.for('jarl.layers.v1');

const getRegistry = (): Registry => {
  const host = globalThis as typeof globalThis & { [REGISTRY_KEY]?: Registry };

  host[REGISTRY_KEY] ??= { layers: [], teardown: null };

  return host[REGISTRY_KEY];
};

const top = (registry: Registry): Layer | undefined => registry.layers[registry.layers.length - 1];

const installListeners = (registry: Registry): (() => void) => {
  // A touch that starts a scroll must not close anything, so touch presses are decided on `click`,
  // which the browser only fires when the finger did not move.
  let lastPointerType = '';

  const pressOutside = (event: Event) => {
    const layer = top(registry);

    if (layer?.isDismissable('outside-press') && !layer.contains(event.composedPath())) {
      layer.dismiss('outside-press', event);
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    lastPointerType = event.pointerType;

    if (event.pointerType !== 'touch') {
      pressOutside(event);
    }
  };

  const onClick = (event: MouseEvent) => {
    if (lastPointerType === 'touch') {
      pressOutside(event);
    }
  };

  // Bubble phase, so a widget inside the layer that handles Escape itself (a combobox clearing its
  // text) can call `preventDefault()` and keep the layer open.
  const onKeyDown = (event: KeyboardEvent) => {
    const layer = top(registry);

    if (event.key !== 'Escape' || event.defaultPrevented || !layer?.isDismissable('escape')) {
      return;
    }

    event.preventDefault();
    layer.dismiss('escape', event);
  };

  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKeyDown);

  return () => {
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDown);
  };
};

/**
 * Puts a layer on top of the stack. Escape and presses outside only reach the layer on top, so nested
 * layers close one at a time, last opened first. Returns the function that removes it.
 */
export const pushLayer = (layer: Layer): (() => void) => {
  const registry = getRegistry();

  registry.layers.push(layer);
  registry.teardown ??= installListeners(registry);

  return () => {
    const index = registry.layers.indexOf(layer);

    if (index === -1) {
      return;
    }

    registry.layers.splice(index, 1);

    if (registry.layers.length === 0) {
      registry.teardown?.();
      registry.teardown = null;
    }
  };
};

/** Whether the layer is the one on top of the stack. */
export const isTopLayer = (layer: Layer): boolean => top(getRegistry()) === layer;
