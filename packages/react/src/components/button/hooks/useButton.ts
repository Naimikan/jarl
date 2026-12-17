'use client';

import { type FocusEvent, type KeyboardEvent, type MouseEvent, useState } from 'react';

import { useFocusable } from '../../../hooks/useFocusable';
import { composeEventHandlers } from '../../../utils/react/composeEventHandlers';
import type { UseButtonProps } from '../types/Button.types';

/**
 * Button behavior with no markup and no styles. Returns the props to spread on the element.
 *
 * The hook cannot know which element you render, so you tell it with `nativeButton`:
 * - `true` (default): a native `<button>`. The browser already handles the keyboard, so the hook
 *   only adds the disabled/focusable semantics and `type="button"`.
 * - `false`: any other element. The hook adds `role="button"`, `tabIndex` and keyboard activation
 *   (Enter on key down, Space on key up, like a native button).
 *
 * Exposed state: `data-disabled` and `data-active` (keyboard press, non-native elements only).
 */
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
      // With `focusable` the element has no `disabled` attribute: without this, a
      // `type="submit"` would submit the form.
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
      // Prevents the page from scrolling; the click fires on key up, like a native button.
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
    // A <button> inside a form submits by default, which is rarely what you want.
    ...(nativeButton && { type: type ?? ('button' as const) }),
    'data-disabled': disabled || undefined,
    'data-active': active || undefined,
    onClick: handleClick,
    // On native buttons we add no keyboard logic: the browser already does the work.
    onKeyDown: disabled ? undefined : nativeButton ? onKeyDown : handleKeyDown,
    onKeyUp: disabled ? undefined : nativeButton ? onKeyUp : handleKeyUp,
    onBlur: nativeButton ? onBlur : handleBlur,
  };
};
