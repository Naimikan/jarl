'use client';

import {
  type FocusEvent,
  type MouseEvent,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { useArrowKeyMove } from '@/hooks/useArrowKeyMove';
import { useAnchored } from '@/utilities/floating/hooks/useAnchored';
import { getFocusableElements } from '@/utils/dom/getFocusableElements';
import { joinTokens } from '@/utils/dom/joinTokens';
import { createRefComposer, mergeProps } from '@/utils/react/mergeProps';
import type { AnchoredOpenChangeDetails } from '@/utilities/floating/types/Anchored.types';
import type { FloatingUserProps } from '@/utilities/floating/types/Floating.types';

import type {
  TooltipOpenChangeDetails,
  UseTooltipProps,
  UseTooltipReturn,
} from '../types/Tooltip.types';

// Consumers' bundlers replace `process.env.NODE_ENV`, so production builds drop the warnings.
// biome-ignore lint/style/useNamingConvention: the name of the environment variable.
declare const process: { env: { NODE_ENV?: string } };

/**
 * How long after a press the focus still comes from it. A screen reader moves the focus without sending
 * any key to the page, so a press cannot count until the next one.
 */
const PRESS_FOCUS = 1000;

/** What a screen reader reads of a node, or close to it: without hidden parts, with the text of images. */
const readNode = (node: Node): string => {
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return node.nodeType === Node.TEXT_NODE ? (node.nodeValue ?? '') : '';
  }

  const element = node as Element;

  return element.getAttribute('aria-hidden') === 'true'
    ? ''
    : element.getAttribute('aria-label') ||
        element.getAttribute('alt') ||
        Array.from(element.childNodes, readNode).join('');
};

const read = (...nodes: (Node | null | undefined)[]) =>
  nodes
    .map((node) => (node ? readNode(node) : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

/** The accessible name of the trigger, in the usual cases. */
const getName = (trigger: HTMLElement): string => {
  // Out of the document, the root is an element, with no `getElementById`.
  const root = trigger.getRootNode() as Partial<Document>;
  const { labels, placeholder, type, value } = trigger as HTMLInputElement;
  const isInputButton = trigger.localName === 'input' && /^(button|reset|submit)$/.test(type);

  return (
    read(
      ...(trigger.getAttribute('aria-labelledby')?.split(/\s+/) ?? []).map((id) =>
        root.getElementById?.(id),
      ),
    ) ||
    trigger.getAttribute('aria-label')?.trim() ||
    read(...(labels ?? [])) ||
    // The browser names a submit or reset button with no value.
    (isInputButton && (value || (type === 'button' ? '' : type))) ||
    read(trigger) ||
    trigger.title ||
    placeholder ||
    ''
  );
};

/**
 * The behavior of a tooltip with no markup and no styles, following the WAI-ARIA Tooltip pattern. Spread
 * `getTriggerProps()` on the element it is about and `getTooltipProps()` on the message.
 *
 * It opens when the pointer rests on the trigger, or at once when the trigger takes the focus from the
 * keyboard. It closes on Escape, on a press of the trigger, and when both have left. The pointer can move
 * onto the message. The trigger is described by the message, unless it is also its name.
 *
 * @example
 * const { getTooltipProps, getTriggerProps } = useTooltip();
 *
 * return (
 *   <>
 *     <button type="button" {...getTriggerProps()}>Archive</button>
 *     <span {...getTooltipProps()}>You can restore it for 30 days</span>
 *   </>
 * );
 *
 * @see https://naimikan.github.io/jarl/docs/components/tooltip
 */
export const useTooltip = (props: UseTooltipProps = {}): UseTooltipReturn => {
  const {
    defaultOpen = false,
    delay,
    disabled = false,
    id: idProp,
    onOpenChange,
    open: openProp,
    placement = 'top',
    ...anchoredOptions
  } = props;

  const generatedId = useId();
  const id = idProp ?? generatedId;

  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [composeTriggerRef] = useState(() => createRefComposer(setTrigger));
  const [composeElementRef] = useState(() => createRefComposer(setElement));
  const isArrowKeyMove = useArrowKeyMove(trigger);
  const pressRef = useRef<Event | undefined>(undefined);
  // The last press, anywhere, with no key after it: its focus may land here, from a label or a dialog.
  const pressedAtRef = useRef(Number.NEGATIVE_INFINITY);

  const onAnchoredOpenChange = (next: boolean, details: AnchoredOpenChangeDetails) => {
    const press = pressRef.current;

    // Nothing changes: a press while closed only cancels a tooltip that was about to open.
    if ((press && !anchored.open) || (disabled && next)) {
      return;
    }

    onOpenChange?.(
      next,
      press ? { event: press, reason: 'trigger-press' } : (details as TooltipOpenChangeDetails),
    );
  };

  const openOption = disabled ? false : openProp;

  const anchored = useAnchored({
    ...anchoredOptions,
    defaultOpen: defaultOpen && !disabled,
    delay:
      typeof delay === 'number' ? delay : { close: delay?.close ?? 0, open: delay?.open ?? 400 },
    disabled,
    id,
    onOpenChange: onAnchoredOpenChange,
    openOn: ['hover', 'focus'],
    placement,
    // The focus never goes into a tooltip, so there is none to give back.
    restoreFocus: false,
    ...(openOption === undefined ? {} : { open: openOption }),
  });
  const { open } = anchored;

  const wasDisabledRef = useRef(disabled);

  // It closes by itself. With `open`, the consumer has to know, or it would open again once enabled, maybe
  // with nobody on the trigger.
  const onDisabledChange = useEffectEvent(() => {
    if (disabled && !wasDisabledRef.current && openProp) {
      onOpenChange?.(false, { reason: 'programmatic' });
    }

    wasDisabledRef.current = disabled;
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: it goes with each change of `disabled`.
  useEffect(() => onDisabledChange(), [disabled]);

  // Rendered by the press itself, as in a dialog that only renders its content while open: the listeners
  // below are late. The `detail` of a click from the keyboard is 0.
  useLayoutEffect(() => {
    if (((window.event as UIEvent | undefined)?.detail ?? 0) > 0) {
      pressedAtRef.current = performance.now();
    }
  }, []);

  // With no trigger too: a press may render it.
  useEffect(() => {
    const ownerDocument = trigger?.ownerDocument ?? document;
    const onPress = () => {
      pressedAtRef.current = performance.now();
    };
    const onKeyDown = () => {
      pressedAtRef.current = Number.NEGATIVE_INFINITY;
    };

    ownerDocument.addEventListener('pointerdown', onPress, true);
    // The click comes with it, however long the press was.
    ownerDocument.addEventListener('pointerup', onPress, true);
    ownerDocument.addEventListener('keydown', onKeyDown, true);

    return () => {
      ownerDocument.removeEventListener('pointerdown', onPress, true);
      ownerDocument.removeEventListener('pointerup', onPress, true);
      ownerDocument.removeEventListener('keydown', onKeyDown, true);
    };
  }, [trigger]);

  // The server and the first render describe the trigger, which is never wrong. Then both texts are read
  // from the DOM, where they end up whatever renders them, and may change without a render of this hook.
  const [repeatsName, setRepeatsName] = useState(false);

  useEffect(() => {
    if (!(trigger && element)) {
      return;
    }

    const compare = () =>
      setRepeatsName(getName(trigger).toLowerCase() === read(element).toLowerCase());
    const observer = new MutationObserver(compare);
    const changes = {
      attributeFilter: ['alt', 'aria-hidden', 'aria-label', 'aria-labelledby', 'value'],
      characterData: true,
      childList: true,
      subtree: true,
    };

    compare();
    observer.observe(element, changes);
    observer.observe(trigger, changes);

    return () => observer.disconnect();
  }, [trigger, element]);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !(open && trigger && element)) {
      return;
    }

    if (!getName(trigger)) {
      console.warn(
        'Jarl: the trigger of a tooltip needs an accessible name of its own. The tooltip only describes it: pass aria-label to an icon-only button.',
      );
    }

    if (getFocusableElements(element).length > 0) {
      console.warn(
        'Jarl: a tooltip cannot hold links, buttons or fields: the keyboard and touch screens do not reach them. Use a popover (useAnchored with openOn: "click").',
      );
    }

    // `tabindex="-1"` is fine: a toolbar moves the focus itself.
    if (trigger.tabIndex < 0 && !trigger.hasAttribute('tabindex')) {
      console.warn(
        'Jarl: the trigger of a tooltip cannot take the focus, so the keyboard never opens it. Use a button, a link or a field.',
      );
    }

    if (element.closest('label')) {
      console.warn(
        'Jarl: a tooltip inside a <label> becomes part of the name of its field. Render it outside, and link the label with htmlFor.',
      );
    }
  }, [open, trigger, element]);

  return {
    getTooltipProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, {
        ...anchored.getFloatingProps({ ref: composeElementRef(user?.ref) }),
        role: 'tooltip' as const,
      }),
    getTriggerProps: <P extends FloatingUserProps>(user?: P) => {
      const { onFocus: openFromFocus, ...triggerProps } = anchored.getTriggerProps({
        ref: composeTriggerRef(user?.ref),
        ...(user?.style ? { style: user.style } : {}),
      });
      const own = user?.['aria-describedby'];

      return mergeProps(user, {
        ...triggerProps,
        'aria-describedby': disabled || repeatsName ? own : joinTokens(own, id),
        onClick: (event: MouseEvent<HTMLElement>) => {
          // The click that chooses the radio the arrow keys reach is not a press.
          if (isArrowKeyMove(event.currentTarget)) {
            return;
          }

          pressRef.current = event.nativeEvent;
          anchored.setOpen(false);
          pressRef.current = undefined;
        },
        onFocus: (event: FocusEvent<HTMLElement>) => {
          // Not the focus of a press, which stays after the pointer leaves. A field always shows its own.
          // Safari does not match `:focus-visible` on the radio that the arrow keys reach.
          if (
            performance.now() - pressedAtRef.current > PRESS_FOCUS &&
            (isArrowKeyMove(event.currentTarget) || event.target.matches(':focus-visible'))
          ) {
            openFromFocus?.(event);
          }
        },
        // Some tools send the mouse events without the pointer ones.
        onMouseDown: () => {
          pressedAtRef.current = performance.now();
        },
      });
    },
    open,
    setOpen: anchored.setOpen,
  };
};
