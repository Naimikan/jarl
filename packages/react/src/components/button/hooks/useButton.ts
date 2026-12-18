'use client';

import { type FocusEvent, type KeyboardEvent, type MouseEvent, useState } from 'react';

import { useFocusable } from '../../../hooks/useFocusable';
import { composeEventHandlers } from '../../../utils/react/composeEventHandlers';
import type { UseButtonProps } from '../types/Button.types';

/**
 * The behavior of `Button` with no markup and no styles. Spread the result on your element.
 *
 * Tell it which element you render with `nativeButton`:
 * - `true` (default): a native `<button>`. The browser handles the keyboard.
 * - `false`: any other element. The hook adds `role="button"`, `tabIndex` and keyboard activation
 *   (Enter on key down, Space on key up, like a native button).
 *
 * Returned props: `role` and keyboard handlers (non-native only), `tabIndex`, `aria-disabled`,
 * `disabled` and `type` (native only), `data-disabled`, `data-active` (keyboard press, non-native only),
 * `onClick`, `onKeyDown`, `onKeyUp`, `onBlur`, plus every prop you passed that the hook does not own.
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
export const useButton = <P extends UseButtonProps>(props: P & UseButtonProps) => {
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

  const [active, setActive] = useState(false);

  const focusableProps = useFocusable(nativeButton ? 'button' : 'div', { disabled, focusable });

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (disabled) {
      event.preventDefault();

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
      setActive(true);
    }
  });

  const handleKeyUp = composeEventHandlers<KeyboardEvent<HTMLElement>>(onKeyUp, (event) => {
    if (event.target !== event.currentTarget) {
      return;
    }

    if (event.key === 'Enter') {
      setActive(false);
    } else if (event.key === ' ') {
      setActive(false);
      event.currentTarget.click();
    }
  });

  const handleBlur = composeEventHandlers<FocusEvent<HTMLElement>>(onBlur, () => {
    setActive(false);
  });

  return {
    ...(!nativeButton && { role: 'button' as const }),
    ...focusableProps,
    ...rest,
    ...(nativeButton && { type: type ?? ('button' as const) }),
    'data-disabled': disabled || undefined,
    'data-active': active || undefined,
    onClick: handleClick,
    onKeyDown: disabled ? undefined : nativeButton ? onKeyDown : handleKeyDown,
    onKeyUp: disabled ? undefined : nativeButton ? onKeyUp : handleKeyUp,
    onBlur: nativeButton ? onBlur : handleBlur,
  };
};
