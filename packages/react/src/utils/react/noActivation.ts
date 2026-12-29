/**
 * The handlers that start something or change the value: none of them runs while disabled. Hover, focus and
 * the end of a press stay. The ones of the capture phase stay too: a part needs them on a disabled `Button`.
 */
export const NO_ACTIVATION = {
  onAuxClick: undefined,
  onClick: undefined,
  onContextMenu: undefined,
  onCut: undefined,
  onDoubleClick: undefined,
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

/** The handlers of `P` that a hook returns as undefined while disabled. */
export type ActivationHandlers<P> = {
  [K in Extract<keyof P, ActivationHandler>]?: P[K] | undefined;
};
