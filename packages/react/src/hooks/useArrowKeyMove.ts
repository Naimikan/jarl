import { useEffect, useRef } from 'react';

import { containsComposed } from '@/utils/dom/containsComposed';
import { getActiveElement } from '@/utils/dom/getActiveElement';

/**
 * Tells whether the arrow key that is down has just brought the focus to an element. The browser clicks
 * the radio that an arrow key reaches, and nothing in that click tells it from the one of a press.
 */
export const useArrowKeyMove = (
  trigger: HTMLElement | null,
  enabled = true,
): ((element: Element) => boolean) => {
  // What had the focus when the arrow key went down. `undefined` with no arrow key down.
  const fromRef = useRef<Element | null | undefined>(undefined);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const ownerDocument = trigger?.ownerDocument ?? document;
    const { defaultView } = ownerDocument;
    const onKeyDown = (event: KeyboardEvent) => {
      // Chrome's autofill sends a `keydown` with no `key`.
      fromRef.current = /^Arrow/.test(event.key) ? getActiveElement(ownerDocument) : undefined;
    };
    const onEnd = () => {
      fromRef.current = undefined;
    };

    ownerDocument.addEventListener('keydown', onKeyDown, true);
    ownerDocument.addEventListener('keyup', onEnd, true);
    ownerDocument.addEventListener('pointerdown', onEnd, true);
    // The `keyup` goes to the window that takes the focus.
    defaultView?.addEventListener('blur', onEnd);

    return () => {
      onEnd();
      ownerDocument.removeEventListener('keydown', onKeyDown, true);
      ownerDocument.removeEventListener('keyup', onEnd, true);
      ownerDocument.removeEventListener('pointerdown', onEnd, true);
      defaultView?.removeEventListener('blur', onEnd);
    };
  }, [trigger, enabled]);

  return (element) => fromRef.current !== undefined && !containsComposed(element, fromRef.current);
};
