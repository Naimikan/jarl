'use client';

import {
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { useArrowKeyMove } from '@/hooks/useArrowKeyMove';
import { useLatest } from '@/hooks/useLatest';
import { containsComposed, getComposedParent } from '@/utils/dom/containsComposed';
import { getActiveElement } from '@/utils/dom/getActiveElement';
import { createRefComposer, mergeProps } from '@/utils/react/mergeProps';

import {
  containsOpened,
  hideWithParent,
  isParentHidden,
  setHidden,
} from '../helpers/hiddenElements';
import { getShownAround } from '../helpers/opening';
import { useFloatingInternal } from './useFloating';
import type {
  AnchoredAlign,
  AnchoredOpenChangeDetails,
  AnchoredOpenChangeReason,
  AnchoredPlacement,
  AnchoredSide,
  UseAnchoredProps,
  UseAnchoredReturn,
} from '../types/Anchored.types';
import type { FloatingOpenChangeDetails, FloatingUserProps } from '../types/Floating.types';

// Consumers' bundlers replace `process.env.NODE_ENV`, so production builds drop the warnings. Written
// out in each condition: a helper function would keep them in the bundle.
// biome-ignore lint/style/useNamingConvention: the name of the environment variable.
declare const process: { env: { NODE_ENV?: string } };

interface Position {
  align: AnchoredAlign;
  side: AnchoredSide;
}

/** Where the element is, and the center of the trigger from its top left corner, for an arrow. */
interface Measure extends Position {
  x: number;
  y: number;
}

// `x-start` and `y-start` follow the writing mode of the page, not the element's: `getArea` replaces the
// `x` ones once the element's direction is known.

const AREAS: Record<AnchoredPlacement, string> = {
  top: 'top',
  'top-start': 'top span-x-end',
  'top-end': 'top span-x-start',
  right: 'right',
  'right-start': 'right span-y-end',
  'right-end': 'right span-y-start',
  bottom: 'bottom',
  'bottom-start': 'bottom span-x-end',
  'bottom-end': 'bottom span-x-start',
  left: 'left',
  'left-start': 'left span-y-end',
  'left-end': 'left span-y-start',
};

const parsePlacement = (placement: AnchoredPlacement): Position => {
  const [side, align = 'center'] = placement.split('-') as [AnchoredSide, AnchoredAlign?];

  return { align, side };
};

/**
 * The area for the element's own direction, which a `dir` below `<html>` can change. The keywords that
 * follow it (`span-self-x-end`) have another name in Chrome 129 to 142 and Safari 26.0 and 26.1.
 */
const getArea = (placement: AnchoredPlacement, direction: string | null): string => {
  const { align, side } = parsePlacement(placement);

  if (!direction || align === 'center' || side === 'left' || side === 'right') {
    return AREAS[placement];
  }

  return `${side} span-${(align === 'start') === (direction === 'rtl') ? 'left' : 'right'}`;
};

// The opposite side first, then the other edge. A wide element may fit on neither side of the trigger in a
// narrow window: above or below, it does not cover it.
const FALLBACKS: Record<AnchoredSide, string> = {
  top: 'flip-block, flip-inline, flip-block flip-inline',
  bottom: 'flip-block, flip-inline, flip-block flip-inline',
  left: 'flip-inline, flip-block, flip-block flip-inline, top, bottom',
  right: 'flip-inline, flip-block, flip-block flip-inline, top, bottom',
};

/** At least this long between the pointer leaving and closing, to cross the gap to the element. */
const HOVER_GRACE = 100;

/**
 * Where the browser placed the element. The offsets of a fixed element ignore transforms, so an entry
 * animation that scales or moves it does not change the result.
 */
const measure = (trigger: HTMLElement, floating: HTMLElement): Measure | null => {
  const anchor = trigger.getBoundingClientRect();
  // The margin box: a margin is the usual way to leave a gap from the trigger.
  const margin = getComputedStyle(floating);
  const top = floating.offsetTop - (Number.parseFloat(margin.marginTop) || 0);
  const left = floating.offsetLeft - (Number.parseFloat(margin.marginLeft) || 0);
  const bottom =
    floating.offsetTop + floating.offsetHeight + (Number.parseFloat(margin.marginBottom) || 0);
  const right =
    floating.offsetLeft + floating.offsetWidth + (Number.parseFloat(margin.marginRight) || 0);

  let side: AnchoredSide;

  if (top >= anchor.bottom - 1) {
    side = 'bottom';
  } else if (bottom <= anchor.top + 1) {
    side = 'top';
  } else if (left >= anchor.right - 1) {
    side = 'right';
  } else if (right <= anchor.left + 1) {
    side = 'left';
  } else {
    return null;
  }

  const vertical = side === 'top' || side === 'bottom';
  const startMatches = Math.abs(vertical ? left - anchor.left : top - anchor.top) < 1;
  const endMatches = Math.abs(vertical ? right - anchor.right : bottom - anchor.bottom) < 1;
  let align: AnchoredAlign = 'center';

  if (startMatches !== endMatches) {
    const rtl = vertical && margin.direction === 'rtl';

    align = startMatches !== rtl ? 'start' : 'end';
  }

  // From inside the border, where an absolutely positioned arrow is placed from.
  return {
    align,
    side,
    x: Math.round(anchor.left + anchor.width / 2 - floating.offsetLeft - floating.clientLeft),
    y: Math.round(anchor.top + anchor.height / 2 - floating.offsetTop - floating.clientTop),
  };
};

/**
 * What can clip the trigger, for an observer: every scroll container around it, but not the window. A tall
 * element is still in view when the page scrolls past its trigger.
 */
const getClip = (trigger: HTMLElement): IntersectionObserverInit => {
  let node: Node | null = trigger;

  while (node) {
    const style = node.nodeType === Node.ELEMENT_NODE ? getComputedStyle(node as Element) : null;

    if (style?.position === 'fixed') {
      // Firefox does not count the clip of a fixed element, such as a dialog, unless it is the root.
      if (node !== trigger && style.overflow !== 'visible') {
        return { root: node as Element };
      }

      break;
    }

    node = getComposedParent(node);
  }

  return { root: trigger.ownerDocument, rootMargin: '99999px' };
};

/** Tells whether an element is in view, now and when it changes. Returns the function that stops it. */
const observeInView = (
  element: HTMLElement,
  options: IntersectionObserverInit,
  onChange: (inView: boolean, box: DOMRectReadOnly) => void,
): (() => void) | undefined => {
  if (typeof IntersectionObserver !== 'function') {
    return undefined;
  }

  const observer = new IntersectionObserver((entries) => {
    // The last one: after a long task, several changes come together.
    const entry = entries.at(-1);

    if (entry) {
      onChange(entry.isIntersecting, entry.boundingClientRect);
    }
  }, options);

  observer.observe(element);

  return () => observer.disconnect();
};

/**
 * A floating element placed next to a trigger, with CSS anchor positioning: the browser keeps it there
 * while the page scrolls or resizes, and moves it to the other side when it does not fit. Spread
 * `getTriggerProps()` on the trigger and `getFloatingProps()` on the element.
 *
 * It has everything `useFloating` has (closing on Escape and outside presses, the shared stack,
 * animations, focus) and opens from the trigger with `openOn`. `data-side` and `data-align` tell where
 * the element ended up. It adds no ARIA: a tooltip, a menu and a select each need their own.
 *
 * @example
 * const { getFloatingProps, getTriggerProps } = useAnchored({ openOn: 'click' });
 *
 * return (
 *   <>
 *     <button type="button" {...getTriggerProps()}>Options</button>
 *     <div {...getFloatingProps()}>…</div>
 *   </>
 * );
 */
export const useAnchored = (props: UseAnchoredProps = {}): UseAnchoredReturn => {
  const {
    defaultOpen = false,
    delay,
    disabled = false,
    flip = true,
    matchTriggerWidth = false,
    onOpenChange,
    open: openProp,
    openOn,
    placement = 'bottom',
    ...floatingOptions
  } = props;

  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [previousDisabled, setPreviousDisabled] = useState(disabled);

  if (disabled !== previousDisabled) {
    setPreviousDisabled(disabled);

    if (disabled) {
      setUncontrolledOpen(false);
    }
  }

  const open = openProp ?? uncontrolledOpen;

  // While the pointer or the focus is on the trigger or the element.
  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);
  // Opened or kept open with a click: only a click, Escape or a press outside closes it. It says
  // nothing while closed: with `open`, the consumer may have turned the click down.
  const openedByClickRef = useRef(false);
  // Open from hover or focus: a press outside goes on to the layers below.
  const transientRef = useRef(false);
  // Closed while hovered or focused: it does not open again until both end.
  const suppressedRef = useRef(false);
  // While `useFloating` gives focus back to the trigger, which must not open the element again.
  const returningFocusRef = useRef(false);
  const wasOpenRef = useRef(false);
  const leftByFocusRef = useRef(false);
  const lastEventRef = useRef<Event | undefined>(undefined);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const requestOpenChange = (next: boolean, details: AnchoredOpenChangeDetails) => {
    clearTimeout(timerRef.current);

    lastEventRef.current = details.event;
    leftByFocusRef.current = !next && details.reason === 'focus';

    if (next) {
      transientRef.current = details.reason === 'hover' || details.reason === 'focus';
      openedByClickRef.current = details.reason === 'click' || (open && openedByClickRef.current);
    } else if (!open) {
      // Closed before it opened, during the delay: no change of `open` will tell.
      suppressedRef.current = hoveredRef.current || focusedRef.current;
    }

    if (openProp === undefined) {
      setUncontrolledOpen(next);
    }

    onOpenChange?.(next, details);
  };

  // Escape, outside presses and a closing parent come from `useFloating`.
  const onFloatingOpenChange = (next: boolean, details: FloatingOpenChangeDetails) => {
    // With `closeOnFocusOut`, the blur that closes it here for `openOn: 'focus'` reaches both hooks.
    if (!details.event || details.event !== lastEventRef.current) {
      requestOpenChange(next, details);
    }
  };

  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [element, setElement] = useState<HTMLElement | null>(null);

  // An element that is only rendered while it is open leaves the document without a `pointerleave` or a
  // `blur`: what is left is the pointer or the focus on the trigger.
  const forgetRemovedElement = useEffectEvent(() => {
    if (trigger?.isConnected && element && !element.isConnected) {
      hoveredRef.current &&= trigger.matches(':hover');
      focusedRef.current &&= containsComposed(trigger, getActiveElement(trigger.ownerDocument));
    }
  });

  // However it closed, from its props and `disabled` too.
  useLayoutEffect(() => {
    if (!open) {
      forgetRemovedElement();
    }

    suppressedRef.current = !open && (hoveredRef.current || focusedRef.current);
    // Not on mount, when nothing has closed.
    returningFocusRef.current = !open && wasOpenRef.current;
    wasOpenRef.current = open;

    if (!open) {
      openedByClickRef.current = false;
      transientRef.current = false;
    }
  }, [open]);

  const floating = useFloatingInternal(
    { ...floatingOptions, onOpenChange: onFloatingOpenChange, open },
    {
      isControlled: openProp !== undefined,
      // Opened from a hidden element: `visibility` is not set on this one until the next render.
      isHidden: () => !!(trigger && element && isParentHidden(trigger, element)),
      isTransient: () => transientRef.current,
      leftByFocus: () => leftByFocusRef.current,
    },
  );

  // Effects run in order: the one of `useFloating` that gives focus back has just run.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it goes with each change of `open`.
  useEffect(() => {
    returningFocusRef.current = false;
  }, [open]);

  const [composeTriggerRef] = useState(() => createRefComposer(setTrigger));
  const [composeElementRef] = useState(() => createRefComposer(setElement));

  // Several React roots on one page need their own `identifierPrefix`, or ids and anchor names repeat.
  const anchorName = `--jarl-anchor-${useId().replace(/[^\w-]/g, '')}`;
  const requested = parsePlacement(placement);
  const [measured, setMeasured] = useState<Measure | null>(null);
  const [direction, setDirection] = useState<string | null>(null);
  const [anchorHidden, setAnchorHidden] = useState(false);
  const area = getArea(placement, direction);

  // Placement is the browser's, which does not tell which fallback it used: measure it, now so the
  // entry animation already has the right side, then whenever the layout may change. The last
  // measure stays after closing, for the exit animation.
  // biome-ignore lint/correctness/useExhaustiveDependencies: area and flip change where it goes.
  useLayoutEffect(() => {
    if (!(open && trigger && element)) {
      return;
    }

    const view = element.ownerDocument.defaultView ?? window;
    let scrolling = false;

    const update = () => {
      if (scrolling) {
        return;
      }

      const position = measure(trigger, element);

      if (position) {
        setMeasured((previous) =>
          previous?.side === position.side &&
          previous.align === position.align &&
          previous.x === position.x &&
          previous.y === position.y
            ? previous
            : position,
        );
      }
    };

    // Until a scroll ends the browser moves the element with the trigger without a layout, so its offsets
    // are old, and it does not choose another side either. Safari 26.0 and 26.1 have anchor positioning
    // but not `scrollend`.
    const scrollEvent = 'onscrollend' in view ? 'scrollend' : 'scroll';
    const onScroll = (event: Event) => {
      scrolling = event.type !== scrollEvent;

      if (!scrolling) {
        measureAfterLayout();
      }
    };

    // Its callback runs right after a layout, before any script can scroll the page again: a timer or an
    // animation frame could measure the trigger in its new place and the element in the old one.
    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;

    const measureAfterLayout = () => {
      // Observing it again calls the callback at the next layout, also when the size is the same.
      resizeObserver?.unobserve(element);
      resizeObserver?.observe(element);
    };

    const { direction: own, writingMode } = getComputedStyle(element);

    // In vertical text, `direction` does not run along `x`.
    setDirection(writingMode === 'horizontal-tb' ? own : null);
    update();
    view.addEventListener('scroll', onScroll, { capture: true, passive: true });
    view.addEventListener(scrollEvent, onScroll, { capture: true, passive: true });
    view.addEventListener('resize', measureAfterLayout);
    resizeObserver?.observe(trigger);
    resizeObserver?.observe(element);

    return () => {
      view.removeEventListener('scroll', onScroll, { capture: true });
      view.removeEventListener(scrollEvent, onScroll, { capture: true });
      view.removeEventListener('resize', measureAfterLayout);
      resizeObserver?.disconnect();
    };
  }, [open, trigger, element, area, flip]);

  // Focus inside an element nobody can see: close it, and focus goes back to the trigger, without
  // scrolling the page back to it.
  const onAnchorHidden = useEffectEvent((floating: HTMLElement, anchor: HTMLElement) => {
    if (containsOpened(floating, getActiveElement(floating.ownerDocument))) {
      anchor.focus({ preventScroll: true });
      requestOpenChange(false, { reason: 'anchor-hidden' });
    }
  });

  useEffect(() => {
    if (!(open && trigger)) {
      return;
    }

    let triggerInView = true;
    let elementInView = true;

    // The page can scroll past the trigger while the user reads or tabs through a tall element.
    const closeOutOfView = () => {
      if (!element || triggerInView || elementInView) {
        return;
      }

      const active = getActiveElement(element.ownerDocument);

      // The focus may be in another element, open inside this one and still in view.
      if (active && (active === element || getShownAround(active) === element)) {
        onAnchorHidden(element, trigger);
      }
    };

    const stopTrigger = observeInView(trigger, {}, (inView) => {
      triggerInView = inView;
      setAnchorHidden(!inView);
      closeOutOfView();
    });
    const stopElement =
      element &&
      observeInView(element, {}, (inView) => {
        elementInView = inView;
        closeOutOfView();
      });

    return () => {
      stopTrigger?.();
      stopElement?.();
      setAnchorHidden(false);
    };
  }, [open, trigger, element]);

  // Kept while it closes, or the element would come back into view for its exit animation. Each opening
  // starts in view, so the element can take the focus.
  const [clipped, setClipped] = useState(false);
  // Rendered in a portal, it does not inherit `visibility` from the element its trigger is in.
  const [parentHidden, setParentHidden] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(open);

  if (open !== previousOpen) {
    setPreviousOpen(open);

    if (open) {
      setClipped(false);
      setParentHidden(false);
    }
  }

  useEffect(() => {
    if (!(open && trigger)) {
      return;
    }

    return observeInView(trigger, getClip(trigger), (inView, { height, width }) => {
      // Without a box there is nothing to clip: a trigger that is not displayed.
      const isClipped = !inView && height + width > 0;

      setClipped(isClipped);

      if (isClipped && element) {
        onAnchorHidden(element, trigger);
      }
    });
  }, [open, trigger, element]);

  const onParentClose = useEffectEvent(() => {
    if (open) {
      requestOpenChange(false, { reason: 'parent-close' });
    }
  });

  // Shown while open and while its exit animations run.
  const shown = open || 'data-ending-style' in floating.getFloatingProps();

  // biome-ignore lint/correctness/useExhaustiveDependencies: each opening starts in view, so look again.
  useLayoutEffect(() => {
    if (!(shown && trigger && element)) {
      return;
    }

    return hideWithParent({ element, onHiddenChange: setParentHidden, onParentClose, trigger });
  }, [open, shown, trigger, element]);

  const hidden = shown && (clipped || parentHidden);

  useLayoutEffect(() => {
    // Not once it has closed: it is not back in view.
    if (element && (hidden || open)) {
      setHidden(element, hidden, open);
    }
  }, [element, hidden, open]);

  // A change waiting for its delay must not happen once the trigger is disabled, nor after unmount.
  useEffect(() => {
    if (disabled) {
      clearTimeout(timerRef.current);
    }
  }, [disabled]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const modes = Array.isArray(openOn) ? openOn : openOn ? [openOn] : [];
  const isArrowKeyMove = useArrowKeyMove(
    trigger,
    modes.includes('click') && modes.includes('focus'),
  );
  const hoverOnly = modes.length > 0 && modes.every((mode) => mode === 'hover');

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && hoverOnly) {
      console.warn(
        "Jarl: useAnchored with openOn: 'hover' alone cannot be opened from the keyboard or by touch. Add 'focus' or 'click'.",
      );
    }
  }, [hoverOnly]);
  const { close: closeDelay = 0, open: openDelay = 0 } =
    typeof delay === 'number' ? { close: delay, open: delay } : (delay ?? {});

  // The props may change during the delay: call the last `onOpenChange`, and not at all when the element
  // is already as asked.
  const changeAfterDelay = useLatest((next: boolean, details: AnchoredOpenChangeDetails) => {
    if (next !== open) {
      requestOpenChange(next, details);
    }
  });

  // Opens or closes to match where the pointer and the focus are.
  const sync = (reason: AnchoredOpenChangeReason, event?: Event) => {
    const active =
      (modes.includes('hover') && hoveredRef.current) ||
      (modes.includes('focus') && focusedRef.current);

    if (!active) {
      suppressedRef.current = false;
    }

    if (disabled || (open && openedByClickRef.current)) {
      return;
    }

    const next = active && !suppressedRef.current;

    // The focus left and the pointer is still there: it opens when its delay ends, not now.
    if (next && !open && reason === 'focus' && !focusedRef.current) {
      return;
    }

    clearTimeout(timerRef.current);

    if (next === open) {
      return;
    }

    const wait = reason !== 'hover' ? 0 : next ? openDelay : Math.max(closeDelay, HOVER_GRACE);
    const details = event ? { event, reason } : { reason };

    if (wait > 0) {
      timerRef.current = setTimeout(() => changeAfterDelay.current(next, details), wait);
    } else {
      requestOpenChange(next, details);
    }
  };

  // A trigger replaced by another element, as with a new `key`, leaves without a `pointerleave` or a `blur`.
  const forgetFocus = useEffectEvent(() => {
    const active = getActiveElement((trigger ?? element)?.ownerDocument ?? document);

    if (![trigger, element].some((each) => each && containsComposed(each, active))) {
      focusedRef.current = false;
      sync('focus');
    }
  });

  const forgetHover = useEffectEvent((event: globalThis.PointerEvent) => {
    const path = event.composedPath();

    if (hoveredRef.current && ![trigger, element].some((each) => each && path.includes(each))) {
      hoveredRef.current = false;
      sync('hover', event);
    }
  });

  const previousTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    // Without one before, it may have taken the focus as it was rendered.
    if (previousTriggerRef.current && focusedRef.current) {
      forgetFocus();
    }

    previousTriggerRef.current = trigger;

    if (!hoveredRef.current) {
      return;
    }

    // Only the next move tells where the pointer is: `:hover` is out of date until then.
    const { ownerDocument } = trigger ?? document.body;
    const onPointerMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== 'touch') {
        ownerDocument.removeEventListener('pointermove', onPointerMove, true);
        forgetHover(event);
      }
    };

    ownerDocument.addEventListener('pointermove', onPointerMove, true);

    return () => ownerDocument.removeEventListener('pointermove', onPointerMove, true);
  }, [trigger]);

  const isInside = (target: EventTarget | null) =>
    (element?.contains(target as Node | null) ?? false) ||
    (trigger?.contains(target as Node | null) ?? false);

  const hoverHandlers = modes.includes('hover')
    ? {
        onPointerEnter: (event: PointerEvent<HTMLElement>) => {
          // A touch fires pointerenter on tap: touch opens with `click` or `focus`.
          if (event.pointerType !== 'touch') {
            hoveredRef.current = true;
            sync('hover', event.nativeEvent);
          }
        },
        onPointerLeave: (event: PointerEvent<HTMLElement>) => {
          if (event.pointerType !== 'touch') {
            hoveredRef.current = false;
            sync('hover', event.nativeEvent);
          }
        },
      }
    : {};

  const onBlur = modes.includes('focus')
    ? {
        onBlur: (event: FocusEvent<HTMLElement>) => {
          // Focus moving between the trigger and the element keeps it open.
          if (!isInside(event.relatedTarget)) {
            focusedRef.current = false;
            sync('focus', event.nativeEvent);
          }
        },
      }
    : {};

  const onFocus = modes.includes('focus')
    ? {
        onFocus: (event: FocusEvent<HTMLElement>) => {
          // React also brings up focus from a portal rendered inside, which is not in the element.
          if (event.currentTarget.contains(event.target)) {
            focusedRef.current = true;
            suppressedRef.current ||= returningFocusRef.current;
            sync('focus', event.nativeEvent);
          }
        },
      }
    : {};

  const onClick = modes.includes('click')
    ? {
        onClick: (event: MouseEvent<HTMLElement>) => {
          // The browser clicks the radio that an arrow key reaches, and its focus has already opened it.
          if (disabled || isArrowKeyMove(event.currentTarget)) {
            return;
          }

          // Open from hover or focus, which a mouse press also gives: the click keeps it open.
          if (open && !openedByClickRef.current && (hoveredRef.current || focusedRef.current)) {
            clearTimeout(timerRef.current);
            openedByClickRef.current = true;
            transientRef.current = false;

            return;
          }

          requestOpenChange(!open, { event: event.nativeEvent, reason: 'click' });
        },
      }
    : {};

  const floatingStyle: CSSProperties & Record<`--jarl-${string}`, string> = {
    positionAnchor: anchorName,
    positionArea: area,
    // `position-visibility` should do this by itself, with its initial value. But that is `always` before
    // Chrome 142, and Firefox 162 and WebKit 27 leave a popover in view.
    ...(hidden ? { visibility: 'hidden' } : {}),
    ...(flip ? { positionTryFallbacks: FALLBACKS[requested.side] } : {}),
    // `anchor-size()` is the trigger's border box, so the element's padding and border must fit in it.
    ...(matchTriggerWidth ? { boxSizing: 'border-box', width: 'anchor-size(width)' } : {}),
    ...(shown && measured
      ? { '--jarl-anchor-x': `${measured.x}px`, '--jarl-anchor-y': `${measured.y}px` }
      : {}),
  };

  const position = (shown && measured) || requested;

  return {
    getFloatingProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, {
        // Through useFloating's getter, so its handlers and these both run.
        ...floating.getFloatingProps({
          ...hoverHandlers,
          ...onBlur,
          ...onFocus,
          ref: composeElementRef(user?.ref),
        }),
        style: floatingStyle,
        'data-align': position.align,
        'data-side': position.side,
        ...(open && (anchorHidden || hidden) ? { 'data-anchor-hidden': '' as const } : {}),
      }),
    getTriggerProps: <P extends FloatingUserProps>(user?: P) => {
      const own = user?.style?.anchorName;

      return mergeProps(user, {
        ...floating.getTriggerProps({
          ...hoverHandlers,
          ...onBlur,
          ...onFocus,
          ...onClick,
          ref: composeTriggerRef(user?.ref),
        }),
        // An element can have several names: keep the one of another hook on the same trigger.
        style: { anchorName: own && own !== 'none' ? `${own}, ${anchorName}` : anchorName },
      });
    },
    open,
    setOpen: (next: boolean) => requestOpenChange(next, { reason: 'programmatic' }),
  };
};
