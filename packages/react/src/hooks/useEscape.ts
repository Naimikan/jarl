import { useEffect } from 'react';

import { useLatest } from './useLatest';

export interface UseEscapeParams {
  callback: (event: KeyboardEvent) => void;
  capture?: boolean;
  disabled?: boolean;
}

const isEscapeKeyPressed = (event: KeyboardEvent) =>
  event.key === 'Escape' || event.code === 'Escape';

export const useEscape = ({ callback, disabled, capture = false }: UseEscapeParams): void => {
  const onEscapeRef = useLatest(callback);

  useEffect(() => {
    if (disabled) {
      return;
    }

    const escapeHandler = (event: KeyboardEvent) => {
      // Already handled: by a widget, or by a floating layer that closed with this Escape.
      if (isEscapeKeyPressed(event) && !event.defaultPrevented) {
        onEscapeRef.current(event);
      }
    };

    window.addEventListener('keydown', escapeHandler, capture);

    return () => {
      window.removeEventListener('keydown', escapeHandler, capture);
    };
  }, [disabled, capture]);
};
