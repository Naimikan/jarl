import { useEffect, useRef } from 'react';

import { containsComposed } from '@/utils/dom/containsComposed';
import { getArrowKey, nextOrder, watchLastInput } from '@/utils/dom/lastInput';

/**
 * Tells whether the arrow key that is down has just brought the focus to an element. The browser clicks
 * the radio that an arrow key reaches, and nothing in that click tells it from the one of a press.
 */
export const useArrowKeyMove = (
  trigger: HTMLElement | null,
  enabled = true,
): ((element: Element) => boolean) => {
  const sinceRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    // Others may have been watching before: a key that was already down is not for this one.
    sinceRef.current = nextOrder();

    return watchLastInput(trigger?.ownerDocument ?? document);
  }, [trigger, enabled]);

  return (element) => {
    const arrow = enabled ? getArrowKey(element.ownerDocument) : undefined;

    return (
      arrow !== undefined &&
      arrow.order > sinceRef.current &&
      !containsComposed(element, arrow.from)
    );
  };
};
