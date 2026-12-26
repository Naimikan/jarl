'use client';

import {
  type FocusEvent,
  type KeyboardEvent,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { containsComposed } from '@/utils/dom/containsComposed';
import { getActiveElement } from '@/utils/dom/getActiveElement';
import { getFocusableElements } from '@/utils/dom/getFocusableElements';
import { getGroupStop } from '@/utils/dom/radioGroup';
import { tryFocus } from '@/utils/dom/tryFocus';
import { createRefComposer, mergeProps } from '@/utils/react/mergeProps';

import {
  type DismissReason,
  type Layer,
  lockDocumentScroll,
  pushLayer,
  type UserDismissReason,
} from '../helpers/layerStack';
import {
  addOpening,
  getOpeners,
  getShownAround,
  passOpener,
  setOpener,
  showInOrder,
  startOpenings,
} from '../helpers/opening';
import { waitForAnimations } from '../helpers/waitForAnimations';
import type {
  FloatingOpenChangeDetails,
  FloatingUserProps,
  UseFloatingProps,
  UseFloatingReturn,
} from '../types/Floating.types';

// Consumers' bundlers replace `process.env.NODE_ENV`, so production builds drop the warning.
// biome-ignore lint/style/useNamingConvention: the name of the environment variable.
declare const process: { env: { NODE_ENV?: string } };

/**
 * - `starting`: open, on the first frame, with `data-starting-style`.
 * - `open`: open; entry animations may still be running.
 * - `ending`: closed, still shown while the exit animations run, with `data-ending-style`.
 * - `closed`: hidden.
 */
type Phase = 'starting' | 'open' | 'ending' | 'closed';

/** For hooks built on this one; not part of the public API. */
export interface FloatingInternals {
  /** Whether the consumer passed `open`, when the hook on top always passes its own. */
  isControlled?: boolean;
  /** Whether it cannot be seen, and must not take the focus when it opens. */
  isHidden?: () => boolean;
  /** Whether the element is open only while the pointer or the focus is on something. */
  isTransient?: () => boolean;
  /** Whether it closed because the focus left it, for a reason that `useFloating` does not know. */
  leftByFocus?: () => boolean;
  /** What makes the element modal while open. Passed in, so `useFloating` alone does not bundle it. */
  modal?: ModalBehavior;
}

export interface ModalBehavior {
  /** Makes the rest of the page inert. Returns the function that undoes it. */
  activate: (element: HTMLElement) => () => void;
  /** Keeps Tab inside the element. */
  trapFocus: (event: KeyboardEvent<HTMLElement>, element: HTMLElement) => void;
}

// A press on the element's `::backdrop` has the element itself as its target.
const isOnBackdrop = (element: HTMLElement, path: EventTarget[], event: Event) => {
  // Not `instanceof`: an iframe's events come from another realm.
  if (path[0] !== element || !('clientX' in event)) {
    return false;
  }

  const { clientX, clientY } = event as MouseEvent;
  const { bottom, left, right, top } = element.getBoundingClientRect();

  return clientX < left || clientX > right || clientY < top || clientY > bottom;
};

const no = () => false;

/**
 * The behavior of any element that floats above the page, with no markup and no styles. Spread
 * `getFloatingProps()` on your element.
 *
 * The element is a `popover="manual"`: the browser shows it in the top layer, above everything and
 * outside any `overflow`, without moving it in the DOM. The hook keeps a stack of the open floating
 * elements, shared by every copy of Jarl on the page: Escape closes only the one on top, so nested ones
 * close one at a time, from the top down, and a press closes every one it is outside of.
 *
 * `data-state` is `open` or `closed`. Entry and exit animations are CSS of yours: `data-starting-style`
 * is present on the first frame after opening and `data-ending-style` while closing, and the hook waits
 * for the element's animations before hiding it and calling `onOpened` / `onClosed`. Without
 * animations, it does not wait.
 *
 * @example
 * const { open, setOpen, getFloatingProps, getTriggerProps } = useFloating();
 *
 * return (
 *   <>
 *     <button type="button" {...getTriggerProps({ onClick: () => setOpen(!open) })}>
 *       Notifications
 *     </button>
 *     <div {...getFloatingProps()}>…</div>
 *   </>
 * );
 */
export const useFloating = (props: UseFloatingProps = {}): UseFloatingReturn =>
  useFloatingInternal(props);

export const useFloatingInternal = (
  props: UseFloatingProps,
  {
    isControlled = props.open !== undefined,
    isHidden = no,
    isTransient: isTransientOption = no,
    leftByFocus = no,
    modal,
  }: FloatingInternals = {},
): UseFloatingReturn => {
  const {
    closeOnEscape = true,
    closeOnFocusOut = false,
    closeOnOutsidePress = true,
    defaultOpen = false,
    id: idProp,
    initialFocus,
    lockScroll = false,
    onClosed,
    onOpenChange,
    onOpened,
    open: openProp,
    restoreFocus = true,
  } = props;

  const generatedId = useId();
  const id = idProp ?? generatedId;

  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;

  const [element, setElement] = useState<HTMLElement | null>(null);
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [composeElementRef] = useState(() => createRefComposer(setElement));
  const [composeTriggerRef] = useState(() => createRefComposer(setTrigger));

  // Mounted with `open`, it opens now, as `{open && <Dialog open />}` does. With `defaultOpen` it was
  // open from the start, so it does not take the focus of a page that loads.
  const [phase, setPhase] = useState<Phase>(open ? (isControlled ? 'starting' : 'open') : 'closed');
  const [previousOpen, setPreviousOpen] = useState(open);

  if (open !== previousOpen) {
    setPreviousOpen(open);
    setPhase(open ? 'starting' : 'ending');
  }

  const focusBeforeOpenRef = useRef<HTMLElement | null>(null);
  // Whether it has opened and its focus has not gone back yet.
  const startedRef = useRef(false);
  // The popover around this one, which cannot be found once the element has left the document.
  const aroundRef = useRef<HTMLElement | undefined>(undefined);
  // Whether focus went inside since it opened: the browser may move it out once the element is inert,
  // before the hook gets to return it.
  const focusWentInsideRef = useRef(false);
  // A press outside puts focus where it lands: on what was pressed, or on the body. Moving it to the
  // trigger first would make a screen reader announce the trigger for nothing. Behind a modal the
  // page is inert, so the press focuses nothing and focus goes back as after Escape.
  const closedByOutsidePressRef = useRef(false);
  // The browser moves the focus in two steps, a blur and a focus, and React closes the element
  // between them, with the focus on the body: it is on its way, not lost.
  const closedByFocusOutRef = useRef(false);
  const focusLetOutRef = useRef(false);
  const announceOpenedRef = useRef(false);

  const requestOpenChange = (next: boolean, details: FloatingOpenChangeDetails) => {
    closedByOutsidePressRef.current = !(next || modal) && details.reason === 'outside-press';
    closedByFocusOutRef.current = !next && details.reason === 'focus-out';

    if (openProp === undefined) {
      setUncontrolledOpen(next);
    }

    onOpenChange?.(next, details);
  };

  const setOpen = (next: boolean) => requestOpenChange(next, { reason: 'programmatic' });

  const isOwn = (node: Node) => element?.contains(node) || trigger?.contains(node);

  const onBlur = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as Element | null;

    // No next target: focus left the window, or went to the body after a press, which is handled as
    // a press outside. A blur that React brings up from a portal it rendered is not the element's:
    // with a `closeOnFocusOut` function, `onFocusMovedOn` follows that focus instead.
    if (!(closeOnFocusOut && open && next && isOwn(event.target)) || isOwn(next)) {
      return;
    }

    if (typeof closeOnFocusOut === 'function' && !closeOnFocusOut(next)) {
      focusLetOutRef.current = true;

      return;
    }

    requestOpenChange(false, { event: event.nativeEvent, reason: 'focus-out' });
  };

  // Focus that a `closeOnFocusOut` function let out into another library's content leaves no blur of
  // the element's own behind it. Close once it moves from there to something the function accepts.
  const onFocusMovedOn = useEffectEvent((event: globalThis.FocusEvent) => {
    // At the document, the target is the host of a shadow root that holds focus: own if the element
    // holds either the host or, when it lives in that shadow root too, the node itself.
    const to = event.target as Element;

    if (isOwn(to) || isOwn(event.composedPath()[0] as Node)) {
      focusLetOutRef.current = false;
    } else if (
      focusLetOutRef.current &&
      typeof closeOnFocusOut === 'function' &&
      closeOnFocusOut(to)
    ) {
      focusLetOutRef.current = false;
      requestOpenChange(false, { event, reason: 'focus-out' });
    }
  });

  const isDismissable = useEffectEvent((reason: UserDismissReason) =>
    reason === 'escape' ? closeOnEscape : closeOnOutsidePress !== false,
  );

  // A press closes a parent and the child inside it in one commit: the parent's cleanup would ask the
  // child, already closed by the press, to close again for `parent-close`.
  const dismiss = useEffectEvent((reason: DismissReason, event?: Event) => {
    if (open) {
      requestOpenChange(false, event ? { reason, event } : { reason });
    }
  });

  const containsPath = useEffectEvent(
    (path: EventTarget[], event: Event) =>
      (element !== null && path.includes(element) && !isOnBackdrop(element, path, event)) ||
      (trigger !== null && path.includes(trigger)) ||
      // By type, not `instanceof`: an iframe's events come from another realm.
      (typeof closeOnOutsidePress === 'function' &&
        event.type.startsWith('pointer') &&
        !closeOnOutsidePress(event as PointerEvent)),
  );

  const isTransient = useEffectEvent(() => isTransientOption());

  const isOpen = useEffectEvent(() => open);

  const finishOpening = useEffectEvent(() => onOpened?.());

  const moveFocusIn = useEffectEvent((floating: HTMLElement) => {
    if (!initialFocus || isHidden()) {
      return;
    }

    const requested = initialFocus === 'first' ? null : initialFocus.current;
    const focusable = requested ? [requested] : getFocusableElements(floating);
    // Those of an element open inside this one go last: it moves its own focus, and gives it back here.
    // It only takes this one when it is modal and was open before, so the rest is inert.
    const isNested = (each: HTMLElement) =>
      !requested && (getShownAround(each) ?? floating) !== floating;

    // The selector also matches elements that cannot take focus now (inside a closed popover, inert,
    // hidden by CSS): try them in order and keep the first that does.
    for (const candidate of [
      ...focusable.filter((each) => !isNested(each)),
      ...focusable.filter(isNested),
    ]) {
      if (tryFocus(getGroupStop(candidate, focusable)) || tryFocus(candidate)) {
        return;
      }
    }

    // It is in the top layer, always in view: scrolling the page to it would only move the page.
    floating.focus({ preventScroll: true });
  });

  const returnFocus = useEffectEvent((floating: HTMLElement) => {
    const document = floating.ownerDocument;
    const previous = focusBeforeOpenRef.current;
    const active = getActiveElement(document);

    // When the window loses the focus, it is still inside: that one goes back.
    const stays =
      closedByOutsidePressRef.current ||
      ((closedByFocusOutRef.current || leftByFocus()) && !containsComposed(floating, active));

    focusBeforeOpenRef.current = null;
    startedRef.current = false;
    closedByOutsidePressRef.current = false;
    closedByFocusOutRef.current = false;

    if (stays) {
      focusWentInsideRef.current = false;

      return;
    }

    const inside = containsComposed(floating, active);
    const wentInside = focusWentInsideRef.current || inside;
    const isLost = () => {
      const now = getActiveElement(document);

      return now === null || now === document.body || containsComposed(floating, now);
    };

    focusWentInsideRef.current = false;

    // Only when focus would be lost: inside the closing element, or already dropped to the body.
    // If the user moved it somewhere else, it stays there.
    if (!isLost()) {
      if (wentInside && active) {
        passOpener(floating, active);
      }

      return;
    }

    // An element that unmounts without having had the focus took nothing with it.
    if (!(restoreFocus && (floating.isConnected || wentInside))) {
      return;
    }

    // Focus may have been nowhere before opening: Safari does not focus a button on click, and a
    // tooltip opens on hover. The trigger takes it only from inside the element; on the body it stays.
    const candidates = [
      typeof restoreFocus === 'object' ? restoreFocus.current : null,
      ...getOpeners(wentInside ? floating : previous),
      ...(wentInside ? [trigger, getShownAround(floating), aroundRef.current] : []),
    ];

    // The first one that takes it, or sends it on: what had it before may be hidden, disabled or gone.
    candidates.some(
      (each) =>
        each && each !== document.body && each !== floating && (tryFocus(each) || !isLost()),
    );
  });

  const finishClosing = useEffectEvent(() => {
    setPhase('closed');
    onClosed?.();
  });

  const getFocusBefore = (floating: HTMLElement) =>
    getActiveElement(floating.ownerDocument) as HTMLElement | null;

  // Before the effects of its content, which may move the focus inside.
  const prepare = useEffectEvent((floating: HTMLElement) => {
    focusBeforeOpenRef.current = getFocusBefore(floating);
  });

  const start = useEffectEvent((floating: HTMLElement) => {
    const active = getFocusBefore(floating);
    const around = getShownAround(floating);

    if (!containsComposed(floating, active)) {
      focusBeforeOpenRef.current = active;
    } else if (around && !containsComposed(around, focusBeforeOpenRef.current)) {
      // The element around this one opened with it, and had nothing else to focus.
      focusBeforeOpenRef.current = null;
    }

    const before = focusBeforeOpenRef.current;

    // Not the body, where the focus is when the browser does not focus a button on click.
    setOpener(floating, before && before !== floating.ownerDocument.body ? before : trigger);
    startedRef.current = true;
    focusWentInsideRef.current = containsComposed(floating, active);
    aroundRef.current = around;
    // A controlled element may have stayed open after a press outside, or opened again from props.
    closedByOutsidePressRef.current = false;
    announceOpenedRef.current = true;
    // Under another modal it is inert until then, and cannot take the focus.
    modal?.activate(floating);
    moveFocusIn(floating);
  });

  // The browser's top layer is outside React: show and hide the popover to match the phase.
  useLayoutEffect(() => {
    if (!element) {
      return;
    }

    if (phase === 'starting') {
      prepare(element);
      addOpening({ element, start: () => start(element) });
    }

    // An element that is only rendered while it is open has left the document when it closes.
    if (typeof element.showPopover !== 'function' || !element.isConnected) {
      return;
    }

    const shown = element.matches(':popover-open');

    if (phase === 'closed' && shown) {
      element.hidePopover();
    } else if (phase !== 'closed' && !shown) {
      showInOrder(element);
    }
  }, [element, phase]);

  useEffect(() => {
    if (!element) {
      // Gone before it finished closing, so it has no animations to wait for.
      if (phase === 'ending') {
        finishClosing();
      }

      return;
    }

    if (phase === 'starting') {
      startOpenings();

      // Transitions start from the styles the browser last computed. Compute them now, with
      // `data-starting-style`, and remove it on the next frame.
      getComputedStyle(element).getPropertyValue('opacity');

      const frame = requestAnimationFrame(() => setPhase('open'));

      return () => cancelAnimationFrame(frame);
    }

    if (phase === 'open' && announceOpenedRef.current) {
      return waitForAnimations(element, () => {
        announceOpenedRef.current = false;
        finishOpening();
      });
    }

    if (phase === 'ending') {
      // Right away, not after the exit animations: the element is inert while it fades out.
      returnFocus(element);

      return waitForAnimations(element, finishClosing);
    }

    return undefined;
  }, [element, phase]);

  const warnedRef = useRef(false);

  // On every render: the element may be rendered some time after it opens.
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !open || element || warnedRef.current) {
      return;
    }

    // The ref of an element that mounts open arrives in the next render. One that is not rendered yet,
    // as while it loads, is fine: look for one that is opening and that no hook has shown. An element
    // open in the server's HTML has no starting style until it hydrates.
    const timer = setTimeout(() => {
      const root = (trigger?.getRootNode() ?? document) as ParentNode;
      const opening = root.querySelectorAll<HTMLElement>(
        '[popover="manual"][data-state="open"][data-starting-style]',
      );
      const isLost = [...opening].some(
        (each) =>
          typeof each.showPopover === 'function' &&
          !each.matches(':popover-open') &&
          // React hides what is in a suspended boundary or a hidden Activity, with no refs, like this.
          !each.closest('[style*="display: none"]'),
      );

      if (isLost) {
        warnedRef.current = true;
        console.warn(
          "Jarl: a floating element is open but cannot be shown, because the hook did not get its ref. Pass your own ref to the function that returns its props, as in getFloatingProps({ ref }), getDialogProps({ ref }) or getTooltipProps({ ref }): next to the spread it replaces the hook's. A component that takes these props has to pass the ref to its element.",
        );
      }
    });

    return () => clearTimeout(timer);
  });

  // From the moment it opens until its exit animations end, so the page does not jump while it fades.
  const scrollLocked = lockScroll && phase !== 'closed';

  useEffect(() => {
    if (!(element && scrollLocked)) {
      return;
    }

    return lockDocumentScroll(element.ownerDocument);
  }, [element, scrollLocked]);

  const followsFocus = open && typeof closeOnFocusOut === 'function';

  useEffect(() => {
    if (!(element && followsFocus)) {
      return;
    }

    const { ownerDocument } = element;

    ownerDocument.addEventListener('focusin', onFocusMovedOn);

    return () => {
      focusLetOutRef.current = false;
      ownerDocument.removeEventListener('focusin', onFocusMovedOn);
    };
  }, [element, followsFocus]);

  useEffect(() => {
    if (!(element && open && modal)) {
      return;
    }

    return modal.activate(element);
  }, [element, open, modal]);

  // On the stack while open. The layer reads the latest props through effect events, so it is not
  // pushed again (and moved to the top) when they change.
  useEffect(() => {
    if (!(element && open)) {
      return;
    }

    const layer: Layer = {
      contains: containsPath,
      dismiss,
      element,
      isDismissable,
      isOpen,
      isTransient,
      modal: modal !== undefined,
    };

    return pushLayer(layer);
  }, [element, open, modal]);

  // Unmounted while open, as `{open && <Dialog open />}` does to close. After the effect that takes
  // `inert` off the page.
  useEffect(() => {
    if (!element) {
      return;
    }

    return () => {
      // Not in the extra cleanup of StrictMode, which leaves the element in the document.
      if (!element.isConnected && startedRef.current) {
        returnFocus(element);
      }
    };
  }, [element]);

  return {
    getFloatingProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, {
        ref: composeElementRef(user?.ref),
        id,
        onBlur,
        onFocus: () => {
          focusWentInsideRef.current = true;
          // Back inside after a press outside that left the element open.
          closedByOutsidePressRef.current = false;
        },
        ...(modal && element
          ? { onKeyDown: (event: KeyboardEvent<HTMLElement>) => modal.trapFocus(event, element) }
          : {}),
        popover: 'manual' as const,
        ...(initialFocus ? { tabIndex: -1 as const } : {}),
        'data-state': open ? ('open' as const) : ('closed' as const),
        ...(phase === 'starting' ? { 'data-starting-style': '' as const } : {}),
        ...(phase === 'ending' ? { 'data-ending-style': '' as const, inert: true } : {}),
      }),
    getTriggerProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, { onBlur, ref: composeTriggerRef(user?.ref) }),
    open,
    setOpen,
  };
};
