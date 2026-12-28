'use client';

import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

import { type UseFocusableReturn, useFocusable } from '@/hooks/useFocusable';
import { composeEventHandlers } from '@/utils/react/composeEventHandlers';

import type { UseButtonProps, UseButtonReturn } from '../types/Button.types';

/**
 * The behavior of `Button` with no markup and no styles. Spread the result on your element.
 *
 * Tell it which element you render with `nativeButton`:
 * - `true` (default): a native `<button>`. The browser handles the keyboard.
 * - `false`: any other element. The hook adds `role="button"`, `tabIndex` and keyboard activation
 *   (Enter on key down, Space on key up, like a native button).
 *
 * `nativeButton` is not checked at runtime: it must match the element you render, or the button
 * will not be focusable (`true` on a `<div>`) or will carry a redundant `role` (`false` on a `<button>`).
 *
 * @example
 * const Card = ({ disabled, ...props }) => {
 *   const buttonProps = useButton({ nativeButton: false, disabled, ...props });
 *
 *   return <div className="jarl-button" {...buttonProps} />;
 * };
 *
 * @see https://naimikan.github.io/jarl/docs/components/button
 */
export const useButton = <P extends UseButtonProps>(
  props: P & UseButtonProps,
): UseButtonReturn<P> => {
  const {
    nativeButton = true,
    disabled = false,
    focusable,
    type,
    onKeyDown,
    onKeyUp,
    onClick,
    onBlur,
    ...rest
  } = props;

  const given = rest as Partial<UseFocusableReturn> & {
    'data-disabled'?: true;
    role?: string;
  };

  const [active, setActive] = useState(false);
  const spacePressed = useRef(false);

  const focusableProps = useFocusable(nativeButton ? 'button' : 'div', { disabled, focusable });

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (disabled) {
      event.preventDefault();
      // The browser sends no click from a native disabled button: a clickable card around it must not get one.
      event.stopPropagation();

      return;
    }

    onClick?.(event);
  };

  const handleKeyDown = composeEventHandlers<KeyboardEvent<HTMLElement>>(onKeyDown, (event) => {
    if (event.target !== event.currentTarget) {
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      setActive(true);
      event.currentTarget.click();
    } else if (event.key === ' ') {
      event.preventDefault();
      spacePressed.current = true;
      setActive(true);
    }
  });

  const handleKeyUp = (event: KeyboardEvent<HTMLElement>) => {
    onKeyUp?.(event);

    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) {
      return;
    }

    const pressed = spacePressed.current;

    // The press ends even when the consumer cancels the activation.
    setActive(false);

    if (event.key === ' ') {
      spacePressed.current = false;

      if (!event.defaultPrevented) {
        event.preventDefault();

        if (pressed) {
          event.currentTarget.click();
        }
      }
    }
  };

  const handleBlur = composeEventHandlers<FocusEvent<HTMLElement>>(onBlur, () => {
    spacePressed.current = false;
    setActive(false);
  });

  // While disabled the consumer's handlers do not run and nothing is activated, but Space must not
  // scroll the page (as on a native button) and a press that started before must still end.
  const handleDisabledKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target === event.currentTarget && event.key === ' ') {
      event.preventDefault();
    }
  };

  const handleDisabledKeyUp = () => {
    spacePressed.current = false;
    setActive(false);
  };

  const tabIndex =
    given.tabIndex ??
    // Disabled by the part, which leaves it out of the tab order.
    (given['data-disabled'] && focusable === undefined ? undefined : focusableProps.tabIndex);

  // Chromium sends no `blur` when an element stops being focusable, and the press would never end.
  useEffect(() => {
    if (!nativeButton && tabIndex === undefined) {
      spacePressed.current = false;
      setActive(false);
    }
  }, [nativeButton, tabIndex]);

  const nativeKeyboardHandlers = disabled
    ? { onKeyDown: undefined, onKeyUp: undefined }
    : { onKeyDown, onKeyUp };
  const keyboardHandlers = nativeButton
    ? nativeKeyboardHandlers
    : disabled
      ? { onKeyDown: handleDisabledKeyDown, onKeyUp: handleDisabledKeyUp }
      : { onKeyDown: handleKeyDown, onKeyUp: handleKeyUp };

  return {
    ...focusableProps,
    ...rest,
    ...(!nativeButton && { role: given.role ?? ('button' as const) }),
    // A part with this button in a `render` function gives it the ones it does not set as undefined.
    'aria-disabled': focusableProps['aria-disabled'] ?? given['aria-disabled'],
    tabIndex,
    // No press starts while disabled. Hover and focus stay, for a tooltip that says why, and so does the
    // end of a press that started before.
    ...(disabled && {
      onDoubleClick: undefined,
      onMouseDown: undefined,
      onPointerDown: undefined,
      onTouchStart: undefined,
    }),
    ...(nativeButton && { type: type ?? ('button' as const) }),
    // A part with this button in its `render` may be disabled when the button does not know it.
    'data-disabled': disabled || given['data-disabled'] || undefined,
    'data-active': active || undefined,
    onClick: handleClick,
    ...keyboardHandlers,
    onBlur: nativeButton ? onBlur : handleBlur,
    // TypeScript cannot follow the press handlers and the role of a generic `P`.
  } as UseButtonReturn<P>;
};
