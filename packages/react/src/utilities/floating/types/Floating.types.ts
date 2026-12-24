import type { FocusEvent, HTMLAttributes, KeyboardEvent, Ref, RefCallback, RefObject } from 'react';

/**
 * Why the open state is changing. `parent-close`: a floating element that contains this one has
 * closed, so this one closes too.
 */
export type FloatingOpenChangeReason =
  'escape' | 'focus-out' | 'outside-press' | 'parent-close' | 'programmatic';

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
   * Whether the element closes when focus moves out of it and its trigger, as with Tab past its last
   * control. An open element that focus has left stays on top of the page with no easy way back to it
   * from the keyboard. Focus that leaves the window does not count. A function turns it on and decides
   * for each move: it gets the element that takes focus, and returning `false` keeps the element open,
   * as for focus that moves into another library's content rendered through a portal. The hook follows
   * focus from there, and the element closes once it moves on to something the function accepts.
   *
   * @default false
   */
  closeOnFocusOut?: boolean | ((target: Element) => boolean);
  /**
   * Whether the element closes on a press outside it, with the main button. The press counts when it
   * ends, and only if it also started outside, so moving away before releasing cancels it (WCAG 2.5.2),
   * and a right click opens the context menu without closing anything. The press closes every
   * floating element it is outside of, from the last opened down, and stops at the first one it is
   * inside, at a modal dialog, which closes alone, and at one where this option is `false`.
   *
   * A function decides for each press: returning `false` counts the press as inside the element, so it
   * closes neither the element nor the ones below it (unless the element only shows on hover or focus,
   * as a tooltip, which a press inside does not keep the others open for), as for a press in another
   * library's content rendered through a portal. Return `false` only for that content, never for a
   * container the page also lives in, or no press closes the element and the ones below it. It runs when the press starts and when
   * it ends, so keep it free of side effects. In a shadow root, `event.target` is the host: read the
   * target from `event.composedPath()`.
   *
   * @default true
   */
  closeOnOutsidePress?: boolean | ((event: PointerEvent) => boolean);
  /**
   * Whether the element starts open (uncontrolled). It is open from the first render, so it does not
   * move focus in with `initialFocus` nor call `onOpened`.
   *
   * @default false
   */
  defaultOpen?: boolean;
  /** The `id` of the floating element. Generated when left out. */
  id?: string;
  /**
   * Where focus goes when the element opens. `'first'`: its first focusable element, or the element
   * itself when it has none. A ref: that element. Without it, focus stays where it is, as a tooltip, a
   * select or a disclosure need. Closing gives focus back either way (see `restoreFocus`).
   */
  initialFocus?: 'first' | RefObject<HTMLElement | null>;
  /**
   * Whether the page behind stops scrolling while the element is open, until its exit animations end.
   * Scroll containers, the element itself included, still scroll. When several open elements lock it,
   * the page scrolls again once the last of them has closed. The `<body>` takes the width of the
   * scrollbar as padding meanwhile, and `<html>` gets it in `--jarl-scrollbar-width` for fixed elements,
   * unless `scrollbar-gutter: stable` on `<html>` keeps its room.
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
  /**
   * Whether the element is open (controlled). Pair it with `onOpenChange` to update it. An element
   * mounted with `open` opens then: focus moves in with `initialFocus`, and goes back when it unmounts.
   */
  open?: boolean;
  /**
   * Whether focus goes back to where it was before opening, when it is inside the element or lost
   * (on `<body>`) at the time it closes. A ref: focus goes to that element instead, for when the one
   * that opened it is gone (a deleted row). After a press outside, focus stays where the press put it,
   * except behind a modal dialog, where the page is inert and focus goes back as after Escape.
   *
   * @default true
   */
  restoreFocus?: boolean | RefObject<HTMLElement | null>;
}

/**
 * Props of yours for an element of the hook, passed to `getFloatingProps` or `getTriggerProps`. Your
 * handlers run before the hook's, and calling `event.preventDefault()` in one skips the hook's. Your
 * `ref` is set too, and your `style` is merged with the hook's.
 */
export type FloatingUserProps = HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> };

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
  /** Closes the element with `closeOnFocusOut`. */
  onBlur: (event: FocusEvent<HTMLElement>) => void;
  /** Notes that focus went inside, to give it back to the trigger when the element closes. */
  onFocus: () => void;
  /** Keeps Tab inside a modal element. */
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
  popover: 'manual';
  ref: RefCallback<HTMLElement>;
  /** With `initialFocus`, lets the element itself take focus: from a ref to it, or with nothing inside to focus. */
  tabIndex?: -1;
}

/** Props to spread on the element that opens and closes the floating element. */
export interface FloatingTriggerProps {
  /** Closes the element with `closeOnFocusOut`. */
  onBlur: (event: FocusEvent<HTMLElement>) => void;
  ref: RefCallback<HTMLElement>;
}

export interface UseFloatingReturn {
  /**
   * Returns the props to spread on the floating element, merged with yours. Pass your own props here,
   * not next to the spread, so they do not replace the hook's.
   */
  getFloatingProps: <P extends FloatingUserProps = FloatingUserProps>(
    props?: P,
  ) => Omit<P, keyof FloatingElementProps> & FloatingElementProps;
  /**
   * Returns the props to spread on the element that toggles the floating element, if there is one,
   * merged with yours. A press on it is not a press outside, so it does not close the element right
   * before the element's own click opens it again.
   */
  getTriggerProps: <P extends FloatingUserProps = FloatingUserProps>(
    props?: P,
  ) => Omit<P, keyof FloatingTriggerProps> & FloatingTriggerProps;
  /** Whether the element is open, or opening. `false` as soon as it starts to close. */
  open: boolean;
  /** Opens or closes the element. Calls `onOpenChange` with the reason `programmatic`. */
  setOpen: (open: boolean) => void;
}
