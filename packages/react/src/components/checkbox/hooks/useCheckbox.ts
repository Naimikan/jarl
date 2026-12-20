'use client';

import {
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type SyntheticEvent,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { useFocusable } from '@/hooks/useFocusable';
import { composeEventHandlers } from '@/utils/react/composeEventHandlers';

import type { UseCheckboxProps, UseCheckboxReturn } from '../types/Checkbox.types';

/**
 * The behavior of `Checkbox` with no markup and no styles. Spread the result on your element.
 *
 * Set `nativeInput: false` when the element is not an `<input type="checkbox">`: the hook then adds
 * the role, the checked state and the keyboard. It is not checked at runtime.
 *
 * @example
 * const PlanCard = ({ children, ...props }) => {
 *   const checkboxProps = useCheckbox({ nativeInput: false, ...props });
 *
 *   return <div className="plan-card" {...checkboxProps}>{children}</div>;
 * };
 *
 * @see https://naimikan.github.io/jarl/docs/components/checkbox
 */
export const useCheckbox = <E extends HTMLElement, P extends UseCheckboxProps<E>>(
  props: P & UseCheckboxProps<E>,
): UseCheckboxReturn<E, P> => {
  const {
    nativeInput = true,
    checked,
    defaultChecked,
    disabled = false,
    focusable,
    indeterminate = false,
    invalid = false,
    ref,
    onCheckedChange,
    onClick,
    onKeyDown,
    onKeyUp,
    onBlur,
    onChange,
    ...rest
  } = props;

  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked ?? false);
  const isControlled = checked !== undefined;
  const currentChecked = isControlled ? checked : uncontrolledChecked;

  const spacePressed = useRef(false);
  const elementRef = useRef<E | null>(null);
  // React fires a checkbox's `onChange` even when its click was cancelled.
  const clickCancelled = useRef(false);

  const focusableProps = useFocusable(nativeInput ? 'input' : 'div', { disabled, focusable });

  // `indeterminate` is a DOM property only, and the browser clears it on every click.
  useLayoutEffect(() => {
    const element = elementRef.current;

    if (nativeInput && element instanceof HTMLInputElement) {
      element.indeterminate = indeterminate;
    }
  });

  const mergedRef = useCallback(
    (node: E | null) => {
      elementRef.current = node;

      const cleanup = typeof ref === 'function' ? ref(node) : undefined;

      if (ref && typeof ref === 'object') {
        ref.current = node;
      }

      return () => {
        elementRef.current = null;

        if (typeof cleanup === 'function') {
          cleanup();
        } else if (typeof ref === 'function') {
          ref(null);
        } else if (ref) {
          ref.current = null;
        }
      };
    },
    [ref],
  );

  const toggle = (event: SyntheticEvent<E>) => {
    const nextChecked = !currentChecked;

    if (!isControlled) {
      setUncontrolledChecked(nextChecked);
    }

    onCheckedChange?.(nextChecked, event);
  };

  const handleClick = (event: MouseEvent<E>) => {
    // `disabled` + `focusable` leaves out the `disabled` attribute, so the browser would still toggle it.
    if (disabled) {
      event.preventDefault();
      clickCancelled.current = true;

      return;
    }

    onClick?.(event);
    clickCancelled.current = event.defaultPrevented;

    if (!(nativeInput || event.defaultPrevented)) {
      toggle(event);
    }
  };

  // Kept even while disabled, so React does not warn about a controlled input without `onChange`.
  const handleChange = (event: ChangeEvent<E>) => {
    const cancelled = clickCancelled.current;

    clickCancelled.current = false;

    if (disabled || cancelled) {
      return;
    }

    onChange?.(event);

    if (event.currentTarget instanceof HTMLInputElement) {
      onCheckedChange?.(event.currentTarget.checked, event);
      event.currentTarget.indeterminate = indeterminate;
    }
  };

  const handleKeyDown = composeEventHandlers<KeyboardEvent<E>>(onKeyDown, (event) => {
    if (event.target === event.currentTarget && event.key === ' ') {
      event.preventDefault();
      spacePressed.current = true;
    }
  });

  const handleKeyUp = composeEventHandlers<KeyboardEvent<E>>(onKeyUp, (event) => {
    if (event.target !== event.currentTarget || event.key !== ' ') {
      return;
    }

    event.preventDefault();

    if (spacePressed.current) {
      spacePressed.current = false;
      event.currentTarget.click();
    }
  });

  const handleBlur = composeEventHandlers<FocusEvent<E>>(onBlur, () => {
    spacePressed.current = false;
  });

  // Space must not scroll the page, as on a disabled native checkbox.
  const handleDisabledKeyDown = (event: KeyboardEvent<E>) => {
    if (event.target === event.currentTarget && event.key === ' ') {
      event.preventDefault();
    }
  };

  const handleDisabledKeyUp = () => {
    spacePressed.current = false;
  };

  const nativeKeyboardHandlers = disabled
    ? { onKeyDown: undefined, onKeyUp: undefined }
    : { onKeyDown, onKeyUp };
  const keyboardHandlers = nativeInput
    ? nativeKeyboardHandlers
    : disabled
      ? { onKeyDown: handleDisabledKeyDown, onKeyUp: handleDisabledKeyUp }
      : { onKeyDown: handleKeyDown, onKeyUp: handleKeyUp };

  const ariaChecked = indeterminate ? ('mixed' as const) : currentChecked;
  const dataState = indeterminate
    ? ('indeterminate' as const)
    : currentChecked
      ? ('checked' as const)
      : ('unchecked' as const);

  return {
    ...(!nativeInput && { role: 'checkbox' as const, 'aria-checked': ariaChecked }),
    ...focusableProps,
    'aria-invalid': invalid || undefined,
    ...rest,
    ...(nativeInput && {
      type: 'checkbox' as const,
      checked,
      defaultChecked,
      onChange: handleChange,
    }),
    'data-disabled': disabled || undefined,
    'data-invalid': invalid || undefined,
    // `indeterminate` has no HTML attribute: this one shows the mixed state before hydration.
    ...(nativeInput && { 'data-indeterminate': indeterminate || undefined }),
    ...(!nativeInput && { 'data-state': dataState }),
    ref: mergedRef,
    onClick: handleClick,
    ...keyboardHandlers,
    onBlur: nativeInput ? onBlur : handleBlur,
  };
};
