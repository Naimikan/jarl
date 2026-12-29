import type { SyntheticEvent } from 'react';

/** Keeps a click or a double click from a clickable card around the control, as the native `disabled` attribute does. */
export const stopEvent = (event: SyntheticEvent): void => event.stopPropagation();

/**
 * The handlers that start something or change the value: none of them runs while disabled. Hover, focus and
 * the end of a press stay. The ones of the capture phase stay too: a part needs them on a disabled `Button`.
 */
export const NO_ACTIVATION = {
  onAuxClick: undefined,
  onClick: undefined,
  onContextMenu: undefined,
  onCut: undefined,
  onDoubleClick: stopEvent as (event: SyntheticEvent) => void,
  onDragStart: undefined,
  onDrop: undefined,
  onKeyDown: undefined,
  onKeyUp: undefined,
  onMouseDown: undefined,
  onPaste: undefined,
  onPointerDown: undefined,
  onTouchStart: undefined,
};

export type ActivationHandler = keyof typeof NO_ACTIVATION;

/** The handlers of `P` that a hook replaces while disabled. */
export type ActivationHandlers<P> = {
  [K in Extract<keyof P, ActivationHandler>]?: P[K] | undefined;
};
