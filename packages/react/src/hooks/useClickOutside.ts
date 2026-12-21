import { type RefObject, useEffect } from 'react';

import { extractElementFromRef } from '../utils/react/extractElementFromRef';
import { useLatest } from './useLatest';

export interface UseClickOutsideParams {
  callback: (event: MouseEvent | TouchEvent) => void;
  disabled?: boolean;
  rootElement: RefObject<HTMLElement | null> | HTMLElement | null;
}

export const useClickOutside = ({
  callback,
  disabled,
  rootElement,
}: UseClickOutsideParams): void => {
  const onClickOutsideRef = useLatest(callback);

  useEffect(() => {
    if (disabled) {
      return;
    }

    const finalRootElement = extractElementFromRef(rootElement);

    const clickOutsideHandler = (event: MouseEvent | TouchEvent) => {
      if (
        finalRootElement &&
        event.target instanceof Node &&
        !finalRootElement.contains(event.target)
      ) {
        onClickOutsideRef.current(event);
      }
    };

    // `pointerdown` covers mouse, pen and touch. Captured on the window, it runs before the floating
    // layers' own listener on the document, while they are still open.
    window.addEventListener('pointerdown', clickOutsideHandler, true);

    return () => {
      window.removeEventListener('pointerdown', clickOutsideHandler, true);
    };
  }, [disabled, rootElement]);
};
