import type { CSSProperties, FocusEvent, MouseEvent, PointerEvent, RefCallback } from 'react';

import type {
  FloatingElementProps,
  FloatingOpenChangeReason,
  FloatingUserProps,
  UseFloatingProps,
} from './Floating.types';

/** The side of the trigger the element is on. */
export type AnchoredSide = 'top' | 'right' | 'bottom' | 'left';

/** How the element lines up with the trigger along that side, in the writing direction. */
export type AnchoredAlign = 'start' | 'center' | 'end';

/** A side, optionally with `-start` or `-end` to line up with that edge of the trigger. */
export type AnchoredPlacement = AnchoredSide | `${AnchoredSide}-start` | `${AnchoredSide}-end`;

/** What the user does to the trigger to open the element. */
export type AnchoredOpenOn = 'click' | 'focus' | 'hover';

/**
 * Why the open state is changing: a reason of `useFloating`, what the user did to the trigger, or
 * `anchor-hidden`: focus was inside the element when a scroll container clipped the trigger, or when
 * both the trigger and the element left the view. `parent-close` also comes to an element in a portal,
 * when the one it was opened from closes while hidden.
 */
export type AnchoredOpenChangeReason = FloatingOpenChangeReason | AnchoredOpenOn | 'anchor-hidden';

export interface AnchoredOpenChangeDetails {
  /** The event behind the change, when there is one. */
  event?: Event;
  reason: AnchoredOpenChangeReason;
}

export interface UseAnchoredProps extends Omit<UseFloatingProps, 'onOpenChange'> {
  /**
   * Milliseconds to wait before opening and before closing on `hover`: a number for both, or
   * `{ open, close }`. Leaving with the pointer closes after at least 100 ms, so the pointer can cross
   * the gap between the trigger and the element. Focus opens and closes right away, so a screen reader
   * reads the element with the trigger.
   *
   * @default 0
   */
  delay?: number | { close?: number; open?: number };
  /**
   * Whether the trigger stops opening and closing the element. When it turns on, an element open in
   * the hook's own state closes; with `open`, closing it is up to you. `setOpen` still works.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Whether the element moves to the opposite side, or lines up with the other edge, when it does not
   * fit where `placement` puts it.
   *
   * @default true
   */
  flip?: boolean;
  /**
   * Whether the element is as wide as the trigger, padding and border included.
   *
   * @default false
   */
  matchTriggerWidth?: boolean;
  /**
   * Called when the element should open or close, with the reason. Without `open`, the hook updates
   * its own state too.
   */
  onOpenChange?: (open: boolean, details: AnchoredOpenChangeDetails) => void;
  /**
   * What opens the element: a `click` on the trigger toggles it; `hover` and `focus` open it while the
   * pointer or the focus is on the trigger or the element. A click on an element open from `hover` or
   * `focus` keeps it open until the next click. Without it, only `open` or `setOpen` do.
   */
  openOn?: AnchoredOpenOn | AnchoredOpenOn[];
  /**
   * Where the element goes, next to the trigger.
   *
   * @default 'bottom'
   */
  placement?: AnchoredPlacement;
}

/** Props to spread on the trigger. The handlers are there only for the `openOn` values that need them. */
export interface AnchoredTriggerProps {
  onBlur: (event: FocusEvent<HTMLElement>) => void;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onPointerEnter?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  ref: RefCallback<HTMLElement>;
  /** `anchor-name`, which the element is placed against. */
  style: CSSProperties;
}

/** Props to spread on the anchored element. */
export interface AnchoredElementProps extends Omit<FloatingElementProps, 'onFocus'> {
  /** The edge of the trigger it lines up with, measured once placed. */
  'data-align': AnchoredAlign;
  /**
   * Present while open and the trigger is out of view. The element is hidden when a scroll container
   * clips the trigger, not when the page scrolls past it. In a portal, it is also hidden with the
   * element it was opened from.
   */
  'data-anchor-hidden'?: '';
  /** The side of the trigger it is on, measured once placed: it may differ from `placement`. */
  'data-side': AnchoredSide;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
  onFocus: (event: FocusEvent<HTMLElement>) => void;
  onPointerEnter?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  /**
   * The CSS anchor positioning that places it next to the trigger, and `visibility: hidden` while a
   * scroll container clips the trigger. Once placed, `--jarl-anchor-x` and `--jarl-anchor-y` are the
   * center of the trigger from the element's top left corner, for an arrow.
   */
  style: CSSProperties;
}

export interface UseAnchoredReturn {
  /**
   * Returns the props to spread on the anchored element, merged with yours. Pass your own props here,
   * not next to the spread, so they do not replace the hook's.
   */
  getFloatingProps: <P extends FloatingUserProps = FloatingUserProps>(
    props?: P,
  ) => Omit<P, keyof AnchoredElementProps> & AnchoredElementProps;
  /** Returns the props to spread on the trigger, merged with yours. */
  getTriggerProps: <P extends FloatingUserProps = FloatingUserProps>(
    props?: P,
  ) => Omit<P, keyof AnchoredTriggerProps> & AnchoredTriggerProps;
  /** Whether the element is open, or opening. `false` as soon as it starts to close. */
  open: boolean;
  /** Opens or closes the element. Calls `onOpenChange` with the reason `programmatic`. */
  setOpen: (open: boolean) => void;
}
