'use client';

import {
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type SyntheticEvent,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { createRefComposer, mergeProps } from '@/utils/react/mergeProps';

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

// `x-start` and `y-start` follow the writing mode, so `-start` lines up with the trigger's start edge
// in right-to-left text too.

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

// The opposite side first, then the other edge.
const FALLBACKS: Record<AnchoredSide, string> = {
  top: 'flip-block, flip-inline, flip-block flip-inline',
  bottom: 'flip-block, flip-inline, flip-block flip-inline',
  left: 'flip-inline, flip-block, flip-block flip-inline',
  right: 'flip-inline, flip-block, flip-block flip-inline',
};

/** At least this long between the pointer leaving and closing, to cross the gap to the element. */
const HOVER_GRACE = 100;

const parsePlacement = (placement: AnchoredPlacement): Position => {
  const [side, align = 'center'] = placement.split('-') as [AnchoredSide, AnchoredAlign?];

  return { align, side };
};

/**
 * Where the browser placed the element. The offsets of a fixed element ignore transforms, so an entry
 * animation that scales or moves it does not change the result.
 */
const measure = (trigger: HTMLElement, floating: HTMLElement): Position | null => {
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

  return { align, side };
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
  // Opened or kept open with a click: only a click, Escape or a press outside closes it.
  const openedByClickRef = useRef(false);
  // Open from hover or focus: a press outside goes on to the layers below.
  const transientRef = useRef(false);
  // Closed by the user while hovered or focused: it does not open again until both end.
  const suppressedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const requestOpenChange = (next: boolean, details: AnchoredOpenChangeDetails) => {
    clearTimeout(timerRef.current);

    if (next) {
      transientRef.current = details.reason === 'hover' || details.reason === 'focus';
    } else {
      openedByClickRef.current = false;
    }

    if (openProp === undefined) {
      setUncontrolledOpen(next);
    }

    onOpenChange?.(next, details);
  };

  // Escape, outside presses and a closing parent come from `useFloating`.
  const onFloatingOpenChange = (next: boolean, details: FloatingOpenChangeDetails) => {
    suppressedRef.current = !next && (hoveredRef.current || focusedRef.current);
    requestOpenChange(next, details);
  };

  const floating = useFloatingInternal(
    { ...floatingOptions, onOpenChange: onFloatingOpenChange, open },
    { isTransient: () => transientRef.current },
  );

  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [composeTriggerRef] = useState(() => createRefComposer(setTrigger));
  const [composeElementRef] = useState(() => createRefComposer(setElement));

  // Several React roots on one page need their own `identifierPrefix`, or ids and anchor names repeat.
  const anchorName = `--jarl-anchor-${useId().replace(/[^\w-]/g, '')}`;
  const requested = parsePlacement(placement);
  const [measured, setMeasured] = useState<Position | null>(null);
  const [anchorHidden, setAnchorHidden] = useState(false);

  // Placement is the browser's, which does not tell which fallback it used: measure it, now so the
  // entry animation already has the right side, then whenever the layout may change. The last
  // measure stays after closing, for the exit animation.
  // biome-ignore lint/correctness/useExhaustiveDependencies: placement and flip change where it goes.
  useLayoutEffect(() => {
    if (!(open && trigger && element)) {
      return;
    }

    const view = element.ownerDocument.defaultView ?? window;
    let frame = 0;

    const update = () => {
      const position = measure(trigger, element);

      if (position) {
        setMeasured((previous) =>
          previous?.side === position.side && previous.align === position.align
            ? previous
            : position,
        );
      }
    };

    const scheduleUpdate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };

    update();
    view.addEventListener('scroll', scheduleUpdate, { capture: true, passive: true });
    view.addEventListener('resize', scheduleUpdate);

    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleUpdate) : null;

    resizeObserver?.observe(trigger);
    resizeObserver?.observe(element);

    return () => {
      cancelAnimationFrame(frame);
      view.removeEventListener('scroll', scheduleUpdate, { capture: true });
      view.removeEventListener('resize', scheduleUpdate);
      resizeObserver?.disconnect();
    };
  }, [open, trigger, element, placement, flip]);

  // Focus inside an element nobody can see: close it, and focus goes back to the trigger, without
  // scrolling the page back to it.
  const onAnchorHidden = useEffectEvent((floating: HTMLElement, anchor: HTMLElement) => {
    const active = floating.ownerDocument.activeElement;

    if (active && floating.contains(active)) {
      anchor.focus({ preventScroll: true });
      requestOpenChange(false, { reason: 'anchor-hidden' });
    }
  });

  // `position-visibility` hides the element when the trigger is out of view; this tells the styles.
  useEffect(() => {
    if (!(open && trigger) || typeof IntersectionObserver !== 'function') {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry) {
        setAnchorHidden(!entry.isIntersecting);

        if (!entry.isIntersecting && element) {
          onAnchorHidden(element, trigger);
        }
      }
    });

    observer.observe(trigger);

    return () => {
      observer.disconnect();
      setAnchorHidden(false);
    };
  }, [open, trigger, element]);

  // A change waiting for its delay must not happen once the trigger is disabled, nor after unmount.
  useEffect(() => {
    if (disabled) {
      clearTimeout(timerRef.current);
    }
  }, [disabled]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const modes = Array.isArray(openOn) ? openOn : openOn ? [openOn] : [];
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

  // Opens or closes to match where the pointer and the focus are.
  const sync = (reason: AnchoredOpenChangeReason, event: SyntheticEvent) => {
    const active =
      (modes.includes('hover') && hoveredRef.current) ||
      (modes.includes('focus') && focusedRef.current);

    if (!active) {
      suppressedRef.current = false;
    }

    if (disabled || openedByClickRef.current) {
      return;
    }

    const next = active && !suppressedRef.current;

    clearTimeout(timerRef.current);

    if (next === open) {
      return;
    }

    const wait = reason !== 'hover' ? 0 : next ? openDelay : Math.max(closeDelay, HOVER_GRACE);
    const change = () => requestOpenChange(next, { event: event.nativeEvent, reason });

    if (wait > 0) {
      timerRef.current = setTimeout(change, wait);
    } else {
      change();
    }
  };

  const isInside = (target: EventTarget | null) =>
    target instanceof Node &&
    ((element?.contains(target) ?? false) || (trigger?.contains(target) ?? false));

  const hoverHandlers = modes.includes('hover')
    ? {
        onPointerEnter: (event: PointerEvent<HTMLElement>) => {
          // A touch fires pointerenter on tap: touch opens with `click` or `focus`.
          if (event.pointerType !== 'touch') {
            hoveredRef.current = true;
            sync('hover', event);
          }
        },
        onPointerLeave: (event: PointerEvent<HTMLElement>) => {
          if (event.pointerType !== 'touch') {
            hoveredRef.current = false;
            sync('hover', event);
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
            sync('focus', event);
          }
        },
      }
    : {};

  const onFocus = modes.includes('focus')
    ? {
        onFocus: (event: FocusEvent<HTMLElement>) => {
          focusedRef.current = true;
          sync('focus', event);
        },
      }
    : {};

  const onClick = modes.includes('click')
    ? {
        onClick: (event: MouseEvent<HTMLElement>) => {
          if (disabled) {
            return;
          }

          // Open from hover or focus, which a mouse press also gives: the click keeps it open.
          if (open && !openedByClickRef.current && (hoveredRef.current || focusedRef.current)) {
            clearTimeout(timerRef.current);
            openedByClickRef.current = true;
            transientRef.current = false;

            return;
          }

          suppressedRef.current = open && (hoveredRef.current || focusedRef.current);
          openedByClickRef.current = !open;
          requestOpenChange(!open, { event: event.nativeEvent, reason: 'click' });
        },
      }
    : {};

  const floatingStyle: CSSProperties = {
    positionAnchor: anchorName,
    positionArea: AREAS[placement],
    positionVisibility: 'anchors-visible',
    ...(flip ? { positionTryFallbacks: FALLBACKS[requested.side] } : {}),
    // `anchor-size()` is the trigger's border box, so the element's padding and border must fit in it.
    ...(matchTriggerWidth ? { boxSizing: 'border-box', width: 'anchor-size(width)' } : {}),
  };

  // Shown while open and while its exit animations run.
  const shown = open || 'data-ending-style' in floating.getFloatingProps();
  const position = (shown && measured) || requested;

  return {
    getFloatingProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, {
        // Through useFloating's getter, so its handlers and these both run.
        ...floating.getFloatingProps({
          ...hoverHandlers,
          ...onBlur,
          ref: composeElementRef(user?.ref),
        }),
        style: floatingStyle,
        'data-align': position.align,
        'data-side': position.side,
        ...(open && anchorHidden ? { 'data-anchor-hidden': '' as const } : {}),
      }),
    getTriggerProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, {
        ...floating.getTriggerProps({
          ...hoverHandlers,
          ...onBlur,
          ...onFocus,
          ...onClick,
          ref: composeTriggerRef(user?.ref),
        }),
        style: { anchorName },
      }),
    open,
    setOpen: (next: boolean) => {
      suppressedRef.current = false;
      requestOpenChange(next, { reason: 'programmatic' });
    },
  };
};
