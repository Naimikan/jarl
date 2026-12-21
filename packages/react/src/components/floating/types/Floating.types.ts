import type { RefCallback } from 'react';

/**
 * Why the open state is changing. `parent-close`: a floating element that contains this one has
 * closed, so this one closes too.
 */
export type FloatingOpenChangeReason = 'escape' | 'outside-press' | 'parent-close' | 'programmatic';

export interface FloatingOpenChangeDetails {
  /** The event behind the change, when there is one. */
  event?: Event;
  reason: FloatingOpenChangeReason;
}

export interface UseFloatingProps {
  /**
   * Whether Escape closes the element. Only the floating element on top of the stack closes. A widget
   * inside that handles Escape itself can call `event.preventDefault()` to keep it open.
   *
   * @default true
   */
  closeOnEscape?: boolean;
  /**
   * Whether the element closes when a press starts outside it. Only the floating element on top of
   * the stack closes, so nested ones close one per press, last opened first.
   *
   * @default true
   */
  closeOnOutsidePress?: boolean;
  /**
   * Whether the element starts open (uncontrolled).
   *
   * @default false
   */
  defaultOpen?: boolean;
  /** The `id` of the floating element. Generated when left out. */
  id?: string;
  /**
   * Whether the page behind stops scrolling while the element is open, until its exit animations end.
   * Scroll containers, the element itself included, still scroll. When several open elements lock it,
   * the page scrolls again once the last of them has closed.
   *
   * @default false
   */
  lockScroll?: boolean;
  /** Called when the element has closed: after its exit animations, or right away without them. */
  onClosed?: () => void;
  /**
   * Called when the element should open or close, with the reason. Without `open`, the hook updates
   * its own state too.
   */
  onOpenChange?: (open: boolean, details: FloatingOpenChangeDetails) => void;
  /** Called when the element has opened: after its entry animations, or right away without them. */
  onOpened?: () => void;
  /** Whether the element is open (controlled). Pair it with `onOpenChange` to update it. */
  open?: boolean;
  /**
   * Whether focus goes back to where it was before opening, when it is inside the element or lost
   * (on `<body>`) at the time it closes.
   *
   * @default true
   */
  restoreFocus?: boolean;
}

/** Props to spread on the floating element. */
export interface FloatingElementProps {
  /** Present while the element is leaving: the styles to end the exit animation at. */
  'data-ending-style'?: '';
  /** Present while the open state is entering: the styles to start the entry animation from. */
  'data-starting-style'?: '';
  'data-state': 'open' | 'closed';
  id: string;
  /** Present while closing: the element no longer takes focus or presses while it fades out. */
  inert?: boolean;
  popover: 'manual';
  ref: RefCallback<HTMLElement>;
}

/** Props to spread on the element that opens and closes the floating element. */
export interface FloatingTriggerProps {
  ref: RefCallback<HTMLElement>;
}

export interface UseFloatingReturn {
  floatingProps: FloatingElementProps;
  /** Whether the element is open, or opening. `false` as soon as it starts to close. */
  open: boolean;
  /** Opens or closes the element. Calls `onOpenChange` with the reason `programmatic`. */
  setOpen: (open: boolean) => void;
  /**
   * Spread on the element that toggles the floating element, if there is one. A press on it is not a
   * press outside, so it does not close the element right before the element's own click opens it again.
   */
  triggerProps: FloatingTriggerProps;
}
