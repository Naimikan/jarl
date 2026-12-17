'use client';

import { type FocusEvent, type KeyboardEvent, type MouseEvent, useState } from 'react';

import { useFocusable } from '../../../hooks/useFocusable';
import { composeEventHandlers } from '../../../utils/react/composeEventHandlers';
import type { UseButtonProps } from '../types/Button.types';

export const useButton = <P extends UseButtonProps>(props: P) => {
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
